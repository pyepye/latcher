import type { ALBEvent } from 'aws-lambda';

import { Html } from '@latcher/http';

import { createALBMatcher, defineRoute } from './ALBMatcher.js';
import type {
  HTTPFilterInput,
  HTTPFilters,
  HTTPHandler,
  HTTPMiddleware,
  HTTPRequest,
  RouteDefinition,
} from './types.js';

type FilterFunction = NonNullable<HTTPFilters['custom']>;

suite('ALB event type', () => {
  test('every request alias defaults the event to ALBEvent', () => {
    expectTypeOf<HTTPRequest['event']>().toEqualTypeOf<ALBEvent>();
    expectTypeOf<Parameters<HTTPHandler>[0]['event']>().toEqualTypeOf<ALBEvent>();
    expectTypeOf<Parameters<RouteDefinition['handler']>[0]['event']>().toEqualTypeOf<ALBEvent>();
  });

  test('HTTPMiddleware defaults the event to ALBEvent', () => {
    // biome-ignore lint/nursery/useExplicitType: HTTPMiddleware types the parameters, which is what this test asserts
    const readsEvent: HTTPMiddleware = async (request, next) => {
      expectTypeOf(request.event).toEqualTypeOf<ALBEvent>();
      return next(request);
    };

    expect(readsEvent).toBeTypeOf('function');
  });

  test('every filter alias defaults the event to ALBEvent', () => {
    expectTypeOf<HTTPFilterInput['event']>().toEqualTypeOf<ALBEvent>();
    expectTypeOf<Parameters<FilterFunction>[0]['event']>().toEqualTypeOf<ALBEvent>();
  });

  test('the matcher hands an inline handler an ALBEvent', () => {
    createALBMatcher().get({
      filters: { path: '/returns' },
      // biome-ignore lint/nursery/useExplicitType: the inferred parameter type is what this test asserts
      handler: async (request) => {
        expectTypeOf(request.event).toEqualTypeOf<ALBEvent>();
      },
    });
  });

  test('defineRoute hands the handler an ALBEvent', () => {
    defineRoute({ filters: { method: 'GET', path: '/returns' } }).handle(async (request) => {
      expectTypeOf(request.event.requestContext.elb.targetGroupArn).toEqualTypeOf<string>();
    });
  });
});

suite('named type arguments', () => {
  test('RouteDefinition takes its path from pathPattern', () => {
    type Route = RouteDefinition<{ pathPattern: '/returns/:returnId'; method: 'POST' }>;

    expectTypeOf<Parameters<Route['handler']>[0]['path']>().toEqualTypeOf<{ returnId: string }>();
  });
});

suite('RouteDefinition response types', () => {
  type HtmlRoute = RouteDefinition<{ pathPattern: '/page'; method: 'GET'; responseType: 'html' }>;

  test('defaults to a JSON route', () => {
    const route: RouteDefinition<{ pathPattern: '/orders'; method: 'GET' }> = {
      filters: { method: 'GET', path: '/orders' },
      responseType: 'json',
      handler: async () => ({ id: '1' }),
    };
    // @ts-expect-error A default route is JSON, so it cannot be an HTML route
    const htmlKind: RouteDefinition['responseType'] = 'html';

    expectTypeOf(route.responseType).toEqualTypeOf(htmlKind);
  });

  test('types a hand-written HTML route that an HTML matcher accepts', () => {
    const route: HtmlRoute = {
      filters: { method: 'GET', path: '/page' },
      responseType: 'html',
      handler: async () => Html('<p>Hello</p>'),
    };

    createALBMatcher({ responseType: 'html', errors: { html: () => Html('<p>Error</p>') } }).route(route);
  });

  test('rejects a plain string on a hand-written HTML route', () => {
    const route: HtmlRoute = {
      filters: { method: 'GET', path: '/page' },
      responseType: 'html',
      // @ts-expect-error An HTML route returns Html, not a plain string
      handler: async () => 'Hello',
    };

    expectTypeOf(route.filters.method).toEqualTypeOf<'GET'>();
  });

  test('types a hand-written text route with its own content type', () => {
    const route: RouteDefinition<{
      pathPattern: '/export';
      method: 'GET';
      responseType: 'text';
      contentType: 'text/csv';
    }> = {
      filters: { method: 'GET', path: '/export' },
      responseType: { type: 'text', contentType: 'text/csv' },
      handler: async () => 'id,name',
    };

    createALBMatcher().route(route);
  });
});
