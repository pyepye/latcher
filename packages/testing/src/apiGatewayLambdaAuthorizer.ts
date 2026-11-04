import type {
  APIGatewayEventRequestContextWithAuthorizer,
  APIGatewayRequestAuthorizerEvent,
  APIGatewayRequestAuthorizerEventV2,
  APIGatewayTokenAuthorizerEvent,
  Context,
} from 'aws-lambda';

import { createMockContext } from './context.js';
import { deepMerge } from './deepMerge.js';
import type { DeepPartial } from './deepPartial.js';
import { type FixtureMap, fixture } from './fixtureHelper.js';

export type APIGatewayLambdaAuthorizerTokenEventOverrides = DeepPartial<APIGatewayTokenAuthorizerEvent>;

export function createAPIGatewayLambdaAuthorizerTokenEvent(
  overrides: APIGatewayLambdaAuthorizerTokenEventOverrides = {},
): APIGatewayTokenAuthorizerEvent {
  const defaults: APIGatewayTokenAuthorizerEvent = {
    type: 'TOKEN',
    authorizationToken: 'Bearer test-token',
    methodArn: 'arn:aws:execute-api:us-east-1:123456789012:abc123/prod/GET/resource',
  };

  return deepMerge(defaults, overrides);
}

export type APIGatewayLambdaAuthorizerRequestV1EventOverrides = DeepPartial<APIGatewayRequestAuthorizerEvent>;

export function createAPIGatewayLambdaAuthorizerRequestV1Event(
  overrides: APIGatewayLambdaAuthorizerRequestV1EventOverrides = {},
): APIGatewayRequestAuthorizerEvent {
  const defaults: APIGatewayRequestAuthorizerEvent = {
    type: 'REQUEST',
    methodArn: 'arn:aws:execute-api:us-east-1:123456789012:abc123/prod/GET/resource',
    resource: '/resource',
    path: '/',
    httpMethod: 'GET',
    headers: {},
    multiValueHeaders: {},
    pathParameters: null,
    queryStringParameters: {},
    multiValueQueryStringParameters: null,
    stageVariables: null,
    requestContext: {
      accountId: '123456789012',
      apiId: 'abc123',
      authorizer: undefined,
      protocol: 'HTTP/1.1',
      httpMethod: 'GET',
      identity: {
        accessKey: null,
        accountId: null,
        apiKey: null,
        apiKeyId: null,
        caller: null,
        clientCert: null,
        cognitoAuthenticationProvider: null,
        cognitoAuthenticationType: null,
        cognitoIdentityId: null,
        cognitoIdentityPoolId: null,
        principalOrgId: null,
        sourceIp: '127.0.0.1',
        user: null,
        userAgent: 'test-agent',
        userArn: null,
      },
      path: '/',
      stage: 'prod',
      requestId: crypto.randomUUID(),
      requestTimeEpoch: 1704067200000,
      resourceId: 'abc123',
      resourcePath: '/resource',
    },
  };

  return deepMerge(defaults, overrides);
}

// A repeated header or query param reaches this authorizer as its last value alone: API Gateway sends
// neither multi-value map on payload format 1.0.
export interface APIGatewayLambdaAuthorizerRequestHttpApiV1Event {
  version: '1.0';
  type: 'REQUEST';
  methodArn: string;
  identitySource: string;
  authorizationToken: string;
  resource: string;
  path: string;
  httpMethod: string;
  headers: Record<string, string | undefined>;
  queryStringParameters: Record<string, string | undefined>;
  pathParameters: Record<string, string | undefined>;
  stageVariables: Record<string, string | undefined>;
  requestContext: Omit<APIGatewayEventRequestContextWithAuthorizer<undefined>, 'authorizer'>;
}

export type APIGatewayLambdaAuthorizerRequestHttpApiV1EventOverrides =
  DeepPartial<APIGatewayLambdaAuthorizerRequestHttpApiV1Event>;

export function createAPIGatewayLambdaAuthorizerRequestHttpApiV1Event(
  overrides: APIGatewayLambdaAuthorizerRequestHttpApiV1EventOverrides = {},
): APIGatewayLambdaAuthorizerRequestHttpApiV1Event {
  const defaults: APIGatewayLambdaAuthorizerRequestHttpApiV1Event = {
    version: '1.0',
    type: 'REQUEST',
    methodArn: 'arn:aws:execute-api:us-east-1:123456789012:abc123/$default/GET/resource',
    identitySource: 'Bearer test-token',
    authorizationToken: 'Bearer test-token',
    resource: '',
    path: '/',
    httpMethod: 'GET',
    headers: {},
    queryStringParameters: {},
    pathParameters: {},
    stageVariables: {},
    requestContext: {
      accountId: '123456789012',
      apiId: 'abc123',
      domainName: 'abc123.execute-api.us-east-1.amazonaws.com',
      domainPrefix: 'abc123',
      extendedRequestId: 'abc123=',
      protocol: 'HTTP/1.1',
      httpMethod: 'GET',
      identity: {
        accessKey: null,
        accountId: null,
        apiKey: null,
        apiKeyId: null,
        caller: null,
        clientCert: null,
        cognitoAuthenticationProvider: null,
        cognitoAuthenticationType: null,
        cognitoIdentityId: null,
        cognitoIdentityPoolId: null,
        principalOrgId: null,
        sourceIp: '127.0.0.1',
        user: null,
        userAgent: 'test-agent',
        userArn: null,
      },
      path: '/',
      stage: '$default',
      requestId: crypto.randomUUID(),
      requestTime: '01/Jan/2024:00:00:00 +0000',
      requestTimeEpoch: 1704067200000,
      resourceId: 'GET /resource',
      resourcePath: '/resource',
    },
  };

  return deepMerge(defaults, overrides);
}

export type APIGatewayLambdaAuthorizerRequestV2EventOverrides = DeepPartial<APIGatewayRequestAuthorizerEventV2>;

export function createAPIGatewayLambdaAuthorizerRequestV2Event(
  overrides: APIGatewayLambdaAuthorizerRequestV2EventOverrides = {},
): APIGatewayRequestAuthorizerEventV2 {
  const defaults: APIGatewayRequestAuthorizerEventV2 = {
    version: '2.0',
    type: 'REQUEST',
    routeArn: 'arn:aws:execute-api:us-east-1:123456789012:abc123/$default/GET/resource',
    identitySource: ['Bearer test-token'],
    routeKey: '$default',
    rawPath: '/',
    rawQueryString: '',
    cookies: [],
    headers: {},
    queryStringParameters: {},
    requestContext: {
      accountId: '123456789012',
      apiId: 'abc123',
      domainName: 'abc123.execute-api.us-east-1.amazonaws.com',
      domainPrefix: 'abc123',
      http: {
        method: 'GET',
        path: '/',
        protocol: 'HTTP/1.1',
        sourceIp: '127.0.0.1',
        userAgent: 'test-agent',
      },
      requestId: crypto.randomUUID(),
      routeKey: '$default',
      stage: '$default',
      time: '01/Jan/2024:00:00:00 +0000',
      timeEpoch: 1704067200000,
    },
  };

  return deepMerge(defaults, overrides);
}

export interface APIGatewayLambdaAuthorizerTokenHandlerEvent {
  event: APIGatewayTokenAuthorizerEvent;
  context: Context;
}

export interface CreateAPIGatewayLambdaAuthorizerTokenHandlerEventOptions {
  event?: APIGatewayLambdaAuthorizerTokenEventOverrides;
  context?: Partial<Context>;
}

export function createAPIGatewayLambdaAuthorizerTokenHandlerEvent(
  options: CreateAPIGatewayLambdaAuthorizerTokenHandlerEventOptions = {},
): APIGatewayLambdaAuthorizerTokenHandlerEvent {
  const event = createAPIGatewayLambdaAuthorizerTokenEvent(options.event);
  const context = createMockContext(options.context);
  return { event, context };
}

export interface APIGatewayLambdaAuthorizerRequestV1HandlerEvent {
  event: APIGatewayRequestAuthorizerEvent;
  context: Context;
}

export interface CreateAPIGatewayLambdaAuthorizerRequestV1HandlerEventOptions {
  event?: APIGatewayLambdaAuthorizerRequestV1EventOverrides;
  context?: Partial<Context>;
}

export function createAPIGatewayLambdaAuthorizerRequestV1HandlerEvent(
  options: CreateAPIGatewayLambdaAuthorizerRequestV1HandlerEventOptions = {},
): APIGatewayLambdaAuthorizerRequestV1HandlerEvent {
  const event = createAPIGatewayLambdaAuthorizerRequestV1Event(options.event);
  const context = createMockContext(options.context);
  return { event, context };
}

export interface APIGatewayLambdaAuthorizerRequestV2HandlerEvent {
  event: APIGatewayRequestAuthorizerEventV2;
  context: Context;
}

export interface CreateAPIGatewayLambdaAuthorizerRequestV2HandlerEventOptions {
  event?: APIGatewayLambdaAuthorizerRequestV2EventOverrides;
  context?: Partial<Context>;
}

export function createAPIGatewayLambdaAuthorizerRequestV2HandlerEvent(
  options: CreateAPIGatewayLambdaAuthorizerRequestV2HandlerEventOptions = {},
): APIGatewayLambdaAuthorizerRequestV2HandlerEvent {
  const event = createAPIGatewayLambdaAuthorizerRequestV2Event(options.event);
  const context = createMockContext(options.context);
  return { event, context };
}

export interface APIGatewayLambdaAuthorizerRequestHttpApiV1HandlerEvent {
  event: APIGatewayLambdaAuthorizerRequestHttpApiV1Event;
  context: Context;
}

export interface CreateAPIGatewayLambdaAuthorizerRequestHttpApiV1HandlerEventOptions {
  event?: APIGatewayLambdaAuthorizerRequestHttpApiV1EventOverrides;
  context?: Partial<Context>;
}

export function createAPIGatewayLambdaAuthorizerRequestHttpApiV1HandlerEvent(
  options: CreateAPIGatewayLambdaAuthorizerRequestHttpApiV1HandlerEventOptions = {},
): APIGatewayLambdaAuthorizerRequestHttpApiV1HandlerEvent {
  const event = createAPIGatewayLambdaAuthorizerRequestHttpApiV1Event(options.event);
  const context = createMockContext(options.context);
  return { event, context };
}

export interface APIGatewayLambdaAuthorizerFixtures {
  apiGatewayLambdaAuthorizerTokenEvent: (
    overrides?: APIGatewayLambdaAuthorizerTokenEventOverrides,
  ) => APIGatewayTokenAuthorizerEvent;
  apiGatewayLambdaAuthorizerTokenHandlerEvent: (
    options?: CreateAPIGatewayLambdaAuthorizerTokenHandlerEventOptions,
  ) => APIGatewayLambdaAuthorizerTokenHandlerEvent;
  apiGatewayLambdaAuthorizerRequestV1Event: (
    overrides?: APIGatewayLambdaAuthorizerRequestV1EventOverrides,
  ) => APIGatewayRequestAuthorizerEvent;
  apiGatewayLambdaAuthorizerRequestV1HandlerEvent: (
    options?: CreateAPIGatewayLambdaAuthorizerRequestV1HandlerEventOptions,
  ) => APIGatewayLambdaAuthorizerRequestV1HandlerEvent;
  apiGatewayLambdaAuthorizerRequestV2Event: (
    overrides?: APIGatewayLambdaAuthorizerRequestV2EventOverrides,
  ) => APIGatewayRequestAuthorizerEventV2;
  apiGatewayLambdaAuthorizerRequestV2HandlerEvent: (
    options?: CreateAPIGatewayLambdaAuthorizerRequestV2HandlerEventOptions,
  ) => APIGatewayLambdaAuthorizerRequestV2HandlerEvent;
  apiGatewayLambdaAuthorizerRequestHttpApiV1Event: (
    overrides?: APIGatewayLambdaAuthorizerRequestHttpApiV1EventOverrides,
  ) => APIGatewayLambdaAuthorizerRequestHttpApiV1Event;
  apiGatewayLambdaAuthorizerRequestHttpApiV1HandlerEvent: (
    options?: CreateAPIGatewayLambdaAuthorizerRequestHttpApiV1HandlerEventOptions,
  ) => APIGatewayLambdaAuthorizerRequestHttpApiV1HandlerEvent;
}

export const apiGatewayLambdaAuthorizerFixtures: FixtureMap<APIGatewayLambdaAuthorizerFixtures> = {
  apiGatewayLambdaAuthorizerTokenEvent: fixture(createAPIGatewayLambdaAuthorizerTokenEvent),
  apiGatewayLambdaAuthorizerTokenHandlerEvent: fixture(createAPIGatewayLambdaAuthorizerTokenHandlerEvent),
  apiGatewayLambdaAuthorizerRequestV1Event: fixture(createAPIGatewayLambdaAuthorizerRequestV1Event),
  apiGatewayLambdaAuthorizerRequestV1HandlerEvent: fixture(createAPIGatewayLambdaAuthorizerRequestV1HandlerEvent),
  apiGatewayLambdaAuthorizerRequestV2Event: fixture(createAPIGatewayLambdaAuthorizerRequestV2Event),
  apiGatewayLambdaAuthorizerRequestV2HandlerEvent: fixture(createAPIGatewayLambdaAuthorizerRequestV2HandlerEvent),
  apiGatewayLambdaAuthorizerRequestHttpApiV1Event: fixture(createAPIGatewayLambdaAuthorizerRequestHttpApiV1Event),
  apiGatewayLambdaAuthorizerRequestHttpApiV1HandlerEvent: fixture(
    createAPIGatewayLambdaAuthorizerRequestHttpApiV1HandlerEvent,
  ),
};
