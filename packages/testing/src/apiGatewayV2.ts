import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyEventV2WithIAMAuthorizer,
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyEventV2WithLambdaAuthorizer,
  Context,
} from 'aws-lambda';

import { createMockContext } from './context.js';
import { deepMerge } from './deepMerge.js';
import type { DeepPartial } from './deepPartial.js';
import { type FixtureMap, fixture } from './fixtureHelper.js';

export interface APIGatewayV2HandlerEvent {
  event: APIGatewayProxyEventV2;
  context: Context;
}

export type APIGatewayV2EventOverrides = Omit<DeepPartial<APIGatewayProxyEventV2>, 'body'> & {
  body?: string | Record<string, unknown> | null;
};

export function createAPIGatewayV2Event(overrides: APIGatewayV2EventOverrides = {}): APIGatewayProxyEventV2 {
  const { body: bodyOverride, ...restOverrides } = overrides;
  const hasBodyOverride = Object.hasOwn(overrides, 'body');

  let resolvedBody: string | undefined;
  if (hasBodyOverride) {
    if (bodyOverride !== null && bodyOverride !== undefined && typeof bodyOverride === 'object') {
      resolvedBody = JSON.stringify(bodyOverride);
    } else if (typeof bodyOverride === 'string') {
      resolvedBody = bodyOverride;
    }
  }

  const defaults: APIGatewayProxyEventV2 = {
    version: '2.0',
    routeKey: '$default',
    rawPath: '/',
    rawQueryString: '',
    headers: {},
    isBase64Encoded: false,
    requestContext: {
      accountId: '123456789012',
      apiId: 'api-id',
      domainName: 'api-id.execute-api.us-east-1.amazonaws.com',
      domainPrefix: 'api-id',
      requestId: crypto.randomUUID(),
      routeKey: '$default',
      stage: '$default',
      time: '01/Jan/2024:00:00:00 +0000',
      timeEpoch: 1704067200000,
      http: {
        method: 'GET',
        path: '/',
        protocol: 'HTTP/1.1',
        sourceIp: '127.0.0.1',
        userAgent: 'test-agent',
      },
    },
    ...(resolvedBody !== undefined ? { body: resolvedBody } : {}),
  };

  return deepMerge(defaults, restOverrides);
}

export interface CreateAPIGatewayV2HandlerEventOptions {
  event?: APIGatewayV2EventOverrides;
  context?: Partial<Context>;
}

export function createAPIGatewayV2HandlerEvent(
  options: CreateAPIGatewayV2HandlerEventOptions = {},
): APIGatewayV2HandlerEvent {
  const event = createAPIGatewayV2Event(options.event);
  const context = createMockContext(options.context);
  return { event, context };
}

export interface APIGatewayV2Fixtures {
  apiGatewayV2Event: (overrides?: APIGatewayV2EventOverrides) => APIGatewayProxyEventV2;
  apiGatewayV2HandlerEvent: (options?: CreateAPIGatewayV2HandlerEventOptions) => APIGatewayV2HandlerEvent;
}

export const apiGatewayV2Fixtures: FixtureMap<APIGatewayV2Fixtures> = {
  apiGatewayV2Event: fixture(createAPIGatewayV2Event),
  apiGatewayV2HandlerEvent: fixture(createAPIGatewayV2HandlerEvent),
};

export type APIGatewayV2WithJWTAuthorizerEventOverrides = Omit<
  DeepPartial<APIGatewayProxyEventV2WithJWTAuthorizer>,
  'body'
> & {
  body?: string | Record<string, unknown> | null;
};

export function createAPIGatewayV2WithJWTAuthorizerEvent(
  overrides: APIGatewayV2WithJWTAuthorizerEventOverrides = {},
): APIGatewayProxyEventV2WithJWTAuthorizer {
  const { body: bodyOverride, ...restOverrides } = overrides;
  const base = createAPIGatewayV2Event({ body: bodyOverride });
  const defaults: APIGatewayProxyEventV2WithJWTAuthorizer = {
    ...base,
    requestContext: {
      ...base.requestContext,
      authorizer: {
        principalId: 'user-1',
        integrationLatency: 50,
        jwt: {
          claims: { sub: 'user-1', iss: 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_example' },
          scopes: ['openid'],
        },
      },
    },
  };
  return deepMerge(defaults, restOverrides);
}

export type APIGatewayV2WithIAMAuthorizerEventOverrides = Omit<
  DeepPartial<APIGatewayProxyEventV2WithIAMAuthorizer>,
  'body'
> & {
  body?: string | Record<string, unknown> | null;
};

export function createAPIGatewayV2WithIAMAuthorizerEvent(
  overrides: APIGatewayV2WithIAMAuthorizerEventOverrides = {},
): APIGatewayProxyEventV2WithIAMAuthorizer {
  const { body: bodyOverride, ...restOverrides } = overrides;
  const base = createAPIGatewayV2Event({ body: bodyOverride });
  const defaults: APIGatewayProxyEventV2WithIAMAuthorizer = {
    ...base,
    requestContext: {
      ...base.requestContext,
      authorizer: {
        iam: {
          accessKey: 'ASIA1EXAMPLE',
          accountId: '123456789012',
          callerId: 'AROA1EXAMPLE:session-name',
          cognitoIdentity: null,
          principalOrgId: 'o-example123',
          userArn: 'arn:aws:iam::123456789012:user/test-user',
          userId: 'AROA1EXAMPLE',
        },
      },
    },
  };
  return deepMerge(defaults, restOverrides);
}

export type APIGatewayV2WithLambdaAuthorizerEventOverrides = Omit<
  DeepPartial<APIGatewayProxyEventV2WithLambdaAuthorizer<Record<string, unknown>>>,
  'body'
> & {
  body?: string | Record<string, unknown> | null;
};

export function createAPIGatewayV2WithLambdaAuthorizerEvent(
  overrides: APIGatewayV2WithLambdaAuthorizerEventOverrides = {},
): APIGatewayProxyEventV2WithLambdaAuthorizer<Record<string, unknown>> {
  const { body: bodyOverride, ...restOverrides } = overrides;
  const base = createAPIGatewayV2Event({ body: bodyOverride });
  const defaults: APIGatewayProxyEventV2WithLambdaAuthorizer<Record<string, unknown>> = {
    ...base,
    requestContext: {
      ...base.requestContext,
      authorizer: {
        lambda: { userId: 'user-1', role: 'admin' },
      },
    },
  };
  return deepMerge(defaults, restOverrides);
}
