import { HTTPMatcher, Html } from '@latcher/http';

import type { VPCLatticeIamAuth } from './auth.js';
import type {
  HTTPFilterInput,
  HTTPFilters,
  HTTPHandler,
  HTTPMiddleware,
  HTTPRequest,
  RouteDefinition,
} from './types.js';
import { createVPCLatticeMatcher, defineRoute } from './VPCLatticeMatcher.js';
import type { VPCLatticeEvent } from './vpcLatticeAdapter.js';
import { type VPCLatticeEventV2, vpcLatticeV2Adapter } from './vpcLatticeV2Adapter.js';

type FilterFunction = NonNullable<HTTPFilters['custom']>;

suite('VPC Lattice event type', () => {
  test('every request alias defaults the event to VPCLatticeEvent', () => {
    expectTypeOf<HTTPRequest['event']>().toEqualTypeOf<VPCLatticeEvent>();
    expectTypeOf<Parameters<HTTPHandler>[0]['event']>().toEqualTypeOf<VPCLatticeEvent>();
    expectTypeOf<Parameters<RouteDefinition['handler']>[0]['event']>().toEqualTypeOf<VPCLatticeEvent>();
  });

  test('HTTPMiddleware defaults the event to VPCLatticeEvent', () => {
    // biome-ignore lint/nursery/useExplicitType: HTTPMiddleware types the parameters, which is what this test asserts
    const readsEvent: HTTPMiddleware = async (request, next) => {
      expectTypeOf(request.event).toEqualTypeOf<VPCLatticeEvent>();
      return next(request);
    };

    expect(readsEvent).toBeTypeOf('function');
  });

  test('every filter alias defaults the event to VPCLatticeEvent', () => {
    expectTypeOf<HTTPFilterInput['event']>().toEqualTypeOf<VPCLatticeEvent>();
    expectTypeOf<Parameters<FilterFunction>[0]['event']>().toEqualTypeOf<VPCLatticeEvent>();
  });

  test('the matcher hands an inline handler a VPCLatticeEvent', () => {
    createVPCLatticeMatcher().get({
      filters: { path: '/stock' },
      // biome-ignore lint/nursery/useExplicitType: the inferred parameter type is what this test asserts
      handler: async (request) => {
        expectTypeOf(request.event).toEqualTypeOf<VPCLatticeEvent>();
      },
    });
  });

  test('defineRoute hands the handler a VPCLatticeEvent', () => {
    defineRoute({ filters: { method: 'GET', path: '/stock' } }).handle(async (request) => {
      expectTypeOf(request.event).toEqualTypeOf<VPCLatticeEvent>();
    });
  });

  test('a requestContext check narrows the event to a 2.0 payload', () => {
    defineRoute({ filters: { method: 'GET', path: '/stock' } }).handle(async (request) => {
      const serviceArn = 'requestContext' in request.event ? request.event.requestContext.serviceArn : undefined;
      expectTypeOf(serviceArn).toEqualTypeOf<string | undefined>();
    });
  });

  test('HTTPMatcher with the 2.0 adapter hands the handler a VPCLatticeEventV2', () => {
    new HTTPMatcher(vpcLatticeV2Adapter).get({
      filters: { path: '/stock' },
      // biome-ignore lint/nursery/useExplicitType: the inferred parameter type is what this test asserts
      handler: async (request) => {
        expectTypeOf(request.event).toEqualTypeOf<VPCLatticeEventV2>();
      },
    });
  });
});

suite('named type arguments', () => {
  test('HTTPRequest takes its auth from the auth key', () => {
    expectTypeOf<HTTPRequest<{ auth: VPCLatticeIamAuth }>['auth']>().toEqualTypeOf<VPCLatticeIamAuth>();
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

    createVPCLatticeMatcher({ responseType: 'html', errors: { html: () => Html('<p>Error</p>') } }).route(route);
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

    createVPCLatticeMatcher().route(route);
  });
});
