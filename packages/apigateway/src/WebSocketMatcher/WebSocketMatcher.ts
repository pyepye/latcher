import type { Context } from 'aws-lambda';

import type { StandardSchemaV1 } from '@standard-schema/spec';

import {
  handleEventWithMiddleware,
  isObject,
  logger,
  orderRoutesBySpecificity,
  safeJsonParse,
  validateSchema,
} from '@latcher/base';
import type { EventTypeMatcherCore } from '@latcher/base/internal';

import { isHTTPShapedResponse, isWebSocketResponse } from './response.js';
import type {
  WebSocketConnectResponse,
  WebSocketConnectRouteDefinition,
  WebSocketDisconnectRouteDefinition,
  WebSocketEvent,
  WebSocketEventType,
  WebSocketFilterInput,
  WebSocketFilters,
  WebSocketMessageRouteDefinitionCore,
  WebSocketMiddlewareCore,
  WebSocketRequestCore,
  WebSocketResult,
  WebSocketRouteDefinition,
} from './types.js';

interface InternalRoute {
  filters: WebSocketFilters;
  bodySchema?: StandardSchemaV1;
  middleware?: WebSocketMiddlewareCore[];
  handler: (request: WebSocketRequestCore) => Promise<WebSocketConnectResponse>;
}

export interface WebSocketMatcherOptions {
  middleware?: WebSocketMiddlewareCore[];
}

type FiltersToRequest<TEventType extends WebSocketEventType | undefined, TBody> = TEventType extends WebSocketEventType
  ? Extract<WebSocketRequestCore<TBody>, { eventType: TEventType }>
  : WebSocketRequestCore<TBody>;

// eventType picks the request branch and routeKey the literal type, so both are re-declared
// generically over the WebSocketFilters base
type WebSocketRouteInputFilters<
  TEventType extends WebSocketEventType | undefined,
  TRouteKey extends string | undefined,
> = Omit<WebSocketFilters, 'eventType' | 'routeKey'> & {
  eventType?: TEventType;
  routeKey?: TRouteKey;
};

interface RouteInput<
  TEventType extends WebSocketEventType | undefined = undefined,
  TRouteKey extends string | undefined = undefined,
  TBodySchema extends StandardSchemaV1 | undefined = undefined,
  TBody = TBodySchema extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<TBodySchema> : unknown,
> {
  filters: WebSocketRouteInputFilters<TEventType, TRouteKey>;
  bodySchema?: TBodySchema;
  middleware?: WebSocketMiddlewareCore<TBody>[];
}

interface RouteBuilder<TRequest, TBody> {
  handle(
    handler: (request: TRequest) => Promise<WebSocketConnectResponse> | Promise<void>,
  ): WebSocketRouteDefinition<{ body: TBody }>;
}

export function defineWebSocketRoute<
  TEventType extends WebSocketEventType | undefined = undefined,
  TRouteKey extends string | undefined = undefined,
  TBodySchema extends StandardSchemaV1 | undefined = undefined,
  TBody = TBodySchema extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<TBodySchema> : unknown,
>(config: RouteInput<TEventType, TRouteKey, TBodySchema>): RouteBuilder<FiltersToRequest<TEventType, TBody>, TBody> {
  return {
    // biome-ignore lint/nursery/useExplicitType: handler type is inferred from RouteBuilder return type
    handle(handler): WebSocketRouteDefinition<{ body: TBody }> {
      return { ...config, handler } as unknown as WebSocketRouteDefinition<{ body: TBody }>;
    },
  };
}

export class WebSocketMatcher implements EventTypeMatcherCore<WebSocketEvent, WebSocketResult> {
  private routes: InternalRoute[] = [];
  private routesOrdered = false;
  private middleware: WebSocketMiddlewareCore[];

  constructor(options?: WebSocketMatcherOptions) {
    this.middleware = options?.middleware ?? [];
  }

  canHandleEvent(event: unknown): event is WebSocketEvent {
    if (!isObject(event)) return false;
    if (Object.hasOwn(event, 'rawPath')) return false;

    const requestContext = event.requestContext;
    if (!isObject(requestContext)) return false;

    return (
      typeof requestContext.connectionId === 'string' &&
      typeof requestContext.eventType === 'string' &&
      typeof requestContext.routeKey === 'string'
    );
  }

  route<
    TEventType extends WebSocketEventType | undefined = undefined,
    TRouteKey extends string | undefined = undefined,
    TBodySchema extends StandardSchemaV1 | undefined = undefined,
    TBody = TBodySchema extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<TBodySchema> : unknown,
  >(definition: {
    filters: WebSocketRouteInputFilters<TEventType, TRouteKey>;
    bodySchema?: TBodySchema;
    middleware?: WebSocketMiddlewareCore<TBody>[];
    handler: (request: FiltersToRequest<TEventType, TBody>) => Promise<WebSocketConnectResponse> | Promise<void>;
  }): this {
    this.routes.push({
      filters: definition.filters,
      bodySchema: definition.bodySchema,
      middleware: definition.middleware as WebSocketMiddlewareCore[] | undefined,
      handler: definition.handler as InternalRoute['handler'],
    });
    this.routesOrdered = false;
    return this;
  }

  connect({ filters, middleware, handler }: WebSocketConnectRouteDefinition): this {
    this.routes.push({
      filters: { ...filters, eventType: 'CONNECT' },
      middleware,
      handler: handler as InternalRoute['handler'],
    });
    this.routesOrdered = false;
    return this;
  }

  disconnect({ filters, middleware, handler }: WebSocketDisconnectRouteDefinition): this {
    this.routes.push({
      filters: { ...filters, eventType: 'DISCONNECT' },
      middleware,
      handler: handler as InternalRoute['handler'],
    });
    this.routesOrdered = false;
    return this;
  }

  message<TBody>({ filters, bodySchema, middleware, handler }: WebSocketMessageRouteDefinitionCore<TBody>): this {
    this.routes.push({
      filters: { ...filters, eventType: 'MESSAGE' },
      bodySchema,
      // @ts-expect-error Contravariance: body-typed route middleware is safe at runtime because the schema validates the body before the chain runs
      middleware,
      handler: handler as InternalRoute['handler'],
    });
    this.routesOrdered = false;
    return this;
  }

  async handleEvent(event: WebSocketEvent, context: Context): Promise<WebSocketResult> {
    const { connectionId, eventType, routeKey, domainName, stage } = event.requestContext;

    const parsedBody = safeJsonParse(event.body);

    const filterInput: WebSocketFilterInput = {
      eventType,
      routeKey,
      body: parsedBody,
      event,
    };

    const route = await this.matchRoute(filterInput);
    if (!route) {
      throw new Error(`No route matched for WebSocket event (eventType: ${eventType}, routeKey: ${routeKey})`);
    }

    const validatedBody = await validateSchema(
      parsedBody,
      route.bodySchema,
      'Body validation failed for WebSocket body',
    );

    const request: WebSocketRequestCore = {
      connectionId,
      domainName,
      stage,
      eventType,
      routeKey,
      body: validatedBody,
      queryStringParameters: event.queryStringParameters,
      event,
      context,
    };

    const allMiddleware = [...this.middleware, ...(route.middleware ?? [])];

    try {
      const response = await handleEventWithMiddleware(allMiddleware, request, route.handler);
      return this.buildResult(response);
    } catch (error) {
      if (isWebSocketResponse(error)) {
        if (isHTTPShapedResponse(error)) {
          logger.warn(
            'An HTTP response was thrown from a WebSocket handler. Its body and headers are dropped, since a WebSocket answer is a status code alone. Use the WebSocket helpers, for example WebSocketUnauthorized()',
            { statusCode: error.statusCode },
          );
        }
        return { statusCode: error.statusCode };
      }
      throw error;
    }
  }

  private orderRoutes(): void {
    if (this.routesOrdered) return;

    this.routes = orderRoutesBySpecificity(this.routes);
    this.routesOrdered = true;
  }

  private async matchRoute(filterInput: WebSocketFilterInput): Promise<InternalRoute | undefined> {
    this.orderRoutes();

    for (const route of this.routes) {
      const { filters } = route;

      if (filters.eventType !== undefined && filters.eventType !== filterInput.eventType) {
        continue;
      }

      if (filters.routeKey !== undefined && filters.routeKey !== filterInput.routeKey) {
        continue;
      }

      if (filters.custom) {
        const match = await filters.custom(filterInput);
        if (!match) continue;
      }
      return route;
    }
    return undefined;
  }

  private buildResult(response: WebSocketConnectResponse): WebSocketResult {
    if (!response) {
      return { statusCode: 200 };
    }

    if (isObject(response) && typeof response.statusCode === 'number') {
      return { statusCode: response.statusCode };
    }

    logger.warn('WebSocket handler returned an unexpected value; defaulting to statusCode 200', { response });
    return { statusCode: 200 };
  }
}

export function createWebSocketMatcher(options?: WebSocketMatcherOptions): WebSocketMatcher {
  return new WebSocketMatcher(options);
}
