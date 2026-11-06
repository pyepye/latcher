import type { Context } from 'aws-lambda';

import type { StandardSchemaV1 } from '@standard-schema/spec';

import {
  handleEventWithMiddleware,
  isKnownEventSource,
  isObject,
  NoRouteMatchedError,
  orderRoutesBySpecificity,
  validateSchema,
} from '@latcher/base';
import type { EventTypeMatcherCore } from '@latcher/base/internal';

import type {
  StepFunctionsFilters,
  StepFunctionsHandlerCore,
  StepFunctionsMiddlewareCore,
  StepFunctionsRequestCore,
  StepFunctionsRouteDefinition,
  StepFunctionsRouteDefinitionCore,
  StepFunctionsTaskTokenHandlerCore,
  StepFunctionsTaskTokenMiddlewareCore,
  StepFunctionsTaskTokenRequestCore,
  StepFunctionsTaskTokenRouteDefinition,
  StepFunctionsTaskTokenRouteDefinitionCore,
} from './types.js';

export interface StepFunctionsMatcherOptions {
  middleware?: StepFunctionsMiddlewareCore[];
}

interface InternalRoute {
  filters: StepFunctionsFilters;
  eventSchema?: StandardSchemaV1;
  isTaskTokenRoute: boolean;
  middleware: StepFunctionsMiddlewareCore[];
  handler: (request: never) => Promise<unknown>;
}

interface TaskTokenRouteBuilder<TInput> {
  handle(handler: StepFunctionsTaskTokenHandlerCore<TInput>): StepFunctionsTaskTokenRouteDefinition<{ input: TInput }>;
}

interface RegularRouteBuilder<TInput> {
  handle(handler: StepFunctionsHandlerCore<TInput>): StepFunctionsRouteDefinition<{ event: TInput }>;
}

// TaskToken route - when filters include taskToken: true
export function defineRoute<
  TEventSchema extends StandardSchemaV1 | undefined = undefined,
  TInput = TEventSchema extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<TEventSchema> : unknown,
>(config: {
  filters: StepFunctionsFilters & { taskToken: true };
  eventSchema?: TEventSchema;
  middleware?: StepFunctionsTaskTokenMiddlewareCore<unknown, NoInfer<TInput>>[];
}): TaskTokenRouteBuilder<TInput>;

// Regular route
export function defineRoute<
  TEventSchema extends StandardSchemaV1 | undefined = undefined,
  TInput = TEventSchema extends StandardSchemaV1 ? StandardSchemaV1.InferOutput<TEventSchema> : unknown,
>(config: {
  filters: StepFunctionsFilters;
  eventSchema?: TEventSchema;
  middleware?: StepFunctionsMiddlewareCore<unknown, NoInfer<TInput>>[];
}): RegularRouteBuilder<TInput>;

export function defineRoute(config: {
  filters: StepFunctionsFilters;
  eventSchema?: StandardSchemaV1;
  middleware?: StepFunctionsMiddlewareCore[] | StepFunctionsTaskTokenMiddlewareCore[];
}): TaskTokenRouteBuilder<unknown> | RegularRouteBuilder<unknown> {
  return {
    handle(
      handler: StepFunctionsHandlerCore | StepFunctionsTaskTokenHandlerCore,
    ): StepFunctionsRouteDefinition<{ event: unknown }> | StepFunctionsTaskTokenRouteDefinition<{ input: unknown }> {
      return {
        filters: config.filters,
        eventSchema: config.eventSchema,
        middleware: config.middleware,
        handler,
      } as StepFunctionsRouteDefinition<{ event: unknown }> | StepFunctionsTaskTokenRouteDefinition<{ input: unknown }>;
    },
  } as TaskTokenRouteBuilder<unknown> | RegularRouteBuilder<unknown>;
}

export class StepFunctionsMatcher implements EventTypeMatcherCore<unknown, unknown> {
  readonly matchTier = 'catchAll';
  private routes: InternalRoute[] = [];
  private routesOrdered = false;
  private middleware: StepFunctionsMiddlewareCore[];
  private readonly matchedRoutes = new WeakMap<Record<string, unknown>, InternalRoute>();

  constructor(options?: StepFunctionsMatcherOptions) {
    this.middleware = options?.middleware ?? [];
  }

  async canHandleEvent(event: unknown): Promise<boolean> {
    if (!isObject(event)) return false;
    if (isKnownEventSource(event)) return false;
    const matched = await this.matchRoute(event);
    return matched !== undefined;
  }

  route<TInput>(definition: StepFunctionsTaskTokenRouteDefinitionCore<TInput>): this;
  route<TInput>(definition: StepFunctionsRouteDefinitionCore<TInput>): this;
  route<TInput>(
    definition: StepFunctionsRouteDefinitionCore<TInput> | StepFunctionsTaskTokenRouteDefinitionCore<TInput>,
  ): this {
    const isTaskToken = definition.filters.taskToken === true;
    this.routes.push({
      filters: definition.filters,
      eventSchema: definition.eventSchema,
      // Cast needed: storing a payload-typed chain in general storage (contravariance). Both request
      // shapes reach the chain through runRoute, which casts the request the same way.
      middleware: (definition.middleware ?? []) as StepFunctionsMiddlewareCore[],
      handler: definition.handler as (request: never) => Promise<unknown>,
      isTaskTokenRoute: isTaskToken,
    });
    this.routesOrdered = false;
    return this;
  }

  async handleEvent(event: unknown, context: Context): Promise<unknown> {
    const route = await this.matchRoute(event);
    if (!route) {
      throw new NoRouteMatchedError('No route matched for Step Functions event');
    }

    if (route.isTaskTokenRoute) {
      return this.handleTaskTokenRoute(event, context, route);
    }

    const validatedEvent = await validateSchema(event, route.eventSchema, 'Event validation failed');
    return this.runRoute(route, { event: validatedEvent, context });
  }

  private async handleTaskTokenRoute(event: unknown, context: Context, route: InternalRoute): Promise<unknown> {
    /* v8 ignore next -- @preserve - Guard is for TS. matchRoute already verified event is an object with TaskToken */
    if (!isObject(event)) {
      throw new Error('Expected object event for TaskToken route');
    }

    const { TaskToken, ...input } = event;
    /* v8 ignore next -- @preserve - Guard is for TS. matchRoute already verified TaskToken is a string */
    if (typeof TaskToken !== 'string') {
      throw new Error('Expected TaskToken in event but none found');
    }

    const validatedInput = await validateSchema(input, route.eventSchema, 'Event validation failed');
    const request: StepFunctionsTaskTokenRequestCore = {
      taskToken: TaskToken,
      input: validatedInput,
      event,
      context,
    };

    return this.runRoute(route, request);
  }

  // A task token request carries the two keys StepFunctionsRequestCore declares, so the cast lets both
  // request shapes run through one chain.
  private async runRoute(route: InternalRoute, request: StepFunctionsRequestCore): Promise<unknown> {
    const allMiddleware = [...this.middleware, ...route.middleware];
    return handleEventWithMiddleware(
      allMiddleware,
      request,
      route.handler as (r: StepFunctionsRequestCore) => Promise<unknown>,
    );
  }

  private orderRoutes(): void {
    if (this.routesOrdered) return;

    this.routes = orderRoutesBySpecificity(this.routes);
    this.routesOrdered = true;
  }

  private async matchRoute(event: unknown): Promise<InternalRoute | undefined> {
    // canHandleEvent and handleEvent both match the same event, so cache the hit to run filters.custom once
    const cached = isObject(event) ? this.matchedRoutes.get(event) : undefined;
    if (cached) return cached;

    this.orderRoutes();

    for (const route of this.routes) {
      const { filters } = route;

      if (filters.taskToken !== undefined) {
        const hasTaskToken = isObject(event) && typeof event.TaskToken === 'string';
        if (hasTaskToken !== filters.taskToken) continue;
      }

      if (filters.custom) {
        const match = await filters.custom({ event });
        if (!match) continue;
      }
      if (isObject(event)) this.matchedRoutes.set(event, route);
      return route;
    }
    return undefined;
  }
}

export function createStepFunctionsMatcher(options?: StepFunctionsMatcherOptions): StepFunctionsMatcher {
  return new StepFunctionsMatcher(options);
}
