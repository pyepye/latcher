import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CfnOutput, CfnResource, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import { Artifact, Pipeline, PipelineType } from 'aws-cdk-lib/aws-codepipeline';
import { LambdaInvokeAction, S3SourceAction, S3Trigger } from 'aws-cdk-lib/aws-codepipeline-actions';
import { LoggingFormat, Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction, type NodejsFunctionProps, OutputFormat } from 'aws-cdk-lib/aws-lambda-nodejs';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { BlockPublicAccess, Bucket } from 'aws-cdk-lib/aws-s3';
import type { Construct, IConstruct } from 'constructs';

import {
  CANARY_STEP,
  PIPELINE_NAME,
  RECONCILE_STEP,
  RELEASE_BUNDLE_KEY,
  ROLLBACK_STEP,
  SOURCE_ACTION_NAME,
  VERIFY_STEP,
} from '../src/config.js';

const AUTO_DELETE_PROVIDER_ID = 'Custom::S3AutoDeleteObjectsCustomResourceProvider';

interface CdkLambdaLogGroupProps {
  id: string;
  handlerPath: string;
  rolePath: string;
  logGroupName: string;
}

const BUNDLE_NAME = 'checkout-service';
const ENVIRONMENT = 'staging';

const srcDir = fileURLToPath(new URL('../src', import.meta.url));
const entry = join(srcDir, 'index.ts');

const sharedBundling: NodejsFunctionProps['bundling'] = {
  format: OutputFormat.ESM,
  target: 'node22',
  minify: true,
  sourceMap: true,
  mainFields: ['module', 'main'],
  // The CodePipeline and S3 clients are bundled rather than taken from the runtime. The Node 22
  // runtime ships a reduced set of AWS SDK packages, and the CodePipeline client is not in it.
  externalModules: [],
  esbuildArgs: { '--conditions': 'module' },
  banner: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);",
};

export class AppStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Holds the release bundle and the pipeline's own artifacts. CodePipeline needs a versioned
    // bucket for an S3 source.
    const releaseBucket = new Bucket(this, 'ReleaseBucket', {
      versioned: true,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // Both functions write here, so one export command covers the whole run.
    const workerLogGroup = new LogGroup(this, 'WorkerLogGroup', {
      logGroupName: `/aws/lambda/${this.stackName}-worker`,
      retention: RetentionDays.ONE_DAY,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const deployerFunctionName = `${this.stackName}-deployer`;
    const notifierFunctionName = `${this.stackName}-notifier`;

    // One bundle, deployed twice. The functionName filter is what routes a job to the right handler,
    // so the names both functions see have to match the names the pipeline invokes.
    const workerProps = {
      entry,
      handler: 'handler',
      runtime: Runtime.NODEJS_22_X,
      memorySize: 512,
      timeout: Duration.seconds(30),
      // The matcher reports the job as failed before the handler's error reaches Lambda, so an async
      // retry would only repeat a failure CodePipeline has recorded.
      retryAttempts: 0,
      loggingFormat: LoggingFormat.JSON,
      logGroup: workerLogGroup,
      environment: {
        DEPLOYER_FUNCTION_NAME: deployerFunctionName,
        NOTIFIER_FUNCTION_NAME: notifierFunctionName,
      },
      bundling: sharedBundling,
    } satisfies NodejsFunctionProps;

    const deployerFn = new NodejsFunction(this, 'DeployerFn', {
      ...workerProps,
      functionName: deployerFunctionName,
    });

    const notifierFn = new NodejsFunction(this, 'NotifierFn', {
      ...workerProps,
      functionName: notifierFunctionName,
    });

    const releaseBundle = new Artifact('ReleaseBundle');
    const verificationReport = new Artifact('VerificationReport');

    // S3Trigger.NONE means the only thing that starts a run is the release script.
    const fetchReleaseBundle = new S3SourceAction({
      actionName: SOURCE_ACTION_NAME,
      bucket: releaseBucket,
      bucketKey: RELEASE_BUNDLE_KEY,
      trigger: S3Trigger.NONE,
      output: releaseBundle,
    });

    const verifyBundle = new LambdaInvokeAction({
      actionName: 'VerifyBundle',
      lambda: deployerFn,
      inputs: [releaseBundle],
      outputs: [verificationReport],
      variablesNamespace: 'VerifyBundle',
      userParameters: { step: VERIFY_STEP, environment: ENVIRONMENT, bundleName: BUNDLE_NAME },
    });

    const pipeline = new Pipeline(this, 'ReleasePipeline', {
      pipelineName: PIPELINE_NAME,
      pipelineType: PipelineType.V2,
      artifactBucket: releaseBucket,
      stages: [
        { stageName: 'Source', actions: [fetchReleaseBundle] },
        { stageName: 'Verify', actions: [verifyBundle] },
      ],
    });

    pipeline.addStage({
      stageName: 'Deploy',
      actions: [
        new LambdaInvokeAction({
          actionName: 'CanaryDeploy',
          lambda: deployerFn,
          // bundleSha is an output variable of VerifyBundle, so the value the verify handler returned
          // arrives here as UserParameters.
          userParameters: {
            step: CANARY_STEP,
            environment: ENVIRONMENT,
            bundleSha: verifyBundle.variable('bundleSha'),
          },
        }),
        new LambdaInvokeAction({
          actionName: 'AnnounceRelease',
          lambda: notifierFn,
          // Not JSON, so the matcher hands the handler the raw string rather than an object.
          userParametersString: 'releases',
        }),
      ],
    });

    // Every action here fails, one per failure the matcher can produce. They share a runOrder, so all
    // three run before the stage gives up.
    pipeline.addStage({
      stageName: 'Recover',
      actions: [
        new LambdaInvokeAction({
          actionName: 'RollbackRelease',
          lambda: deployerFn,
          userParameters: { step: ROLLBACK_STEP, environment: ENVIRONMENT },
        }),
        new LambdaInvokeAction({
          actionName: 'ReconcileLedger',
          lambda: deployerFn,
          // Consuming the verification report proves VerifyBundle uploaded it. A missing output
          // artifact fails this action before the matcher ever sees the job.
          inputs: [releaseBundle, verificationReport],
          userParameters: { step: RECONCILE_STEP, environment: ENVIRONMENT },
        }),
        new LambdaInvokeAction({
          actionName: 'VerifyRollbackBundle',
          lambda: deployerFn,
          inputs: [releaseBundle],
          // VerifyParametersSchema requires an environment, and this action does not set one.
          userParameters: { step: VERIFY_STEP, bundleName: BUNDLE_NAME },
        }),
      ],
    });

    new CfnOutput(this, 'ReleaseBucketName', { value: releaseBucket.bucketName });
    new CfnOutput(this, 'PipelineName', { value: pipeline.pipelineName });
    new CfnOutput(this, 'WorkerLogGroupName', { value: workerLogGroup.logGroupName });

    this.attachCdkLambdaLogGroup({
      id: 'AutoDeleteObjectsLogGroup',
      handlerPath: `${AUTO_DELETE_PROVIDER_ID}/Handler`,
      rolePath: `${AUTO_DELETE_PROVIDER_ID}/Role`,
      logGroupName: `/aws/lambda/${this.stackName}-auto-delete-objects`,
    });
  }

  // CDK builds this Lambda and its role with no log group option. Lambda delivers the last lines of
  // a delete after the stack has gone, so the role must not be able to create a log group.
  private attachCdkLambdaLogGroup({ id, handlerPath, rolePath, logGroupName }: CdkLambdaLogGroupProps): void {
    const handler = findConstruct(this, handlerPath);
    const role = findConstruct(this, rolePath);
    if (!(handler instanceof CfnResource && role instanceof CfnResource)) {
      throw new Error(`No CDK Lambda at ${handlerPath} with a role at ${rolePath}. CDK may have renamed them.`);
    }

    const logGroup = new LogGroup(this, id, {
      logGroupName,
      retention: RetentionDays.ONE_DAY,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    handler.addPropertyOverride('LoggingConfig', { LogGroup: logGroup.logGroupName });
    role.addPropertyDeletionOverride('ManagedPolicyArns');
    role.addPropertyOverride('Policies', [
      {
        PolicyName: 'WriteOwnLogGroup',
        PolicyDocument: {
          Version: '2012-10-17',
          Statement: [
            { Effect: 'Allow', Action: ['logs:CreateLogStream', 'logs:PutLogEvents'], Resource: logGroup.logGroupArn },
          ],
        },
      },
    ]);
  }
}

function findConstruct(scope: IConstruct, path: string): IConstruct | undefined {
  let current: IConstruct | undefined = scope;
  for (const childId of path.split('/')) {
    current = current?.node.tryFindChild(childId);
  }
  return current;
}
