import { paginateListDiscoveredResources } from '@aws-sdk/client-config-service';
import { defineConfigScheduledRoute } from '@latcher/config';

import { ACCOUNT_ID, configRuleName, configServiceClient } from '../environment.js';
import { withAccountContext } from '../middleware/withAccountContext.js';
import { reportAccountEvaluation } from '../utils/evaluations.js';
import { LambdaInventoryParametersSchema } from '../utils/schemas.js';

export const recordFunctionInventory = defineConfigScheduledRoute({
  filters: {
    configRuleName: configRuleName('lambdaInventory'),
    accountId: ACCOUNT_ID,
  },
  ruleParametersSchema: LambdaInventoryParametersSchema,
  middleware: [withAccountContext],
}).handle(async (request) => {
  const pages = paginateListDiscoveredResources(
    { client: configServiceClient },
    { resourceType: 'AWS::Lambda::Function' },
  );

  let count = 0;
  for await (const page of pages) {
    count += page.resourceIdentifiers?.length ?? 0;
  }

  const { maxFunctions } = request.ruleParameters;
  const complianceType = count <= maxFunctions ? 'COMPLIANT' : 'NON_COMPLIANT';

  await reportAccountEvaluation(
    request,
    complianceType,
    `${count} of at most ${maxFunctions} Lambda functions recorded`,
  );
});
