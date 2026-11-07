import type { TypeArg, TypeArgs } from '@latcher/base';
import type { AnyHTTPMethod, AnyResponseKind, JsonBody, PathParams, ResponseBody, ResponseKind } from '@latcher/http';
import type {
  HTTPFilterInputCore,
  HTTPFiltersCore,
  HTTPHandlerCore,
  HTTPMiddlewareCore,
  HTTPRequestCore,
  RouteDefinitionCore,
} from '@latcher/http/internal';

import type { VPCLatticeAuth } from './auth.js';
import type { VPCLatticeEvent } from './vpcLatticeAdapter.js';

export interface HTTPRequestTypes {
  path?: unknown;
  query?: unknown;
  auth?: VPCLatticeAuth;
  body?: unknown;
  event?: unknown;
}

interface HTTPRequestDefaults {
  path: Record<string, string>;
  query: Record<string, string | undefined>;
  auth: VPCLatticeAuth;
  body: unknown;
  event: VPCLatticeEvent;
}

export interface HTTPHandlerTypes extends HTTPRequestTypes {
  response?: unknown;
}

interface HTTPHandlerDefaults extends HTTPRequestDefaults {
  response: JsonBody;
}

interface HTTPMiddlewareDefaults {
  path: Record<string, string>;
  query: Record<string, unknown>;
  auth: VPCLatticeAuth;
  body: unknown;
  response: AnyResponseKind;
  event: VPCLatticeEvent;
}

export interface HTTPFiltersTypes {
  pathPattern?: string;
  method?: AnyHTTPMethod;
  auth?: unknown;
  event?: unknown;
}

interface HTTPFiltersDefaults {
  pathPattern: string;
  method: AnyHTTPMethod;
  auth: VPCLatticeAuth;
  event: VPCLatticeEvent;
}

export interface HTTPFilterInputTypes {
  event?: unknown;
  auth?: unknown;
}

interface HTTPFilterInputDefaults {
  event: VPCLatticeEvent;
  auth: VPCLatticeAuth;
}

export interface RouteDefinitionTypes {
  pathPattern?: string;
  path?: unknown;
  query?: unknown;
  auth?: VPCLatticeAuth;
  body?: unknown;
  response?: unknown;
  method?: AnyHTTPMethod;
  responseType?: ResponseKind;
  contentType?: string;
  event?: unknown;
}

interface RouteDefinitionDefaults {
  pathPattern: string;
  query: Record<string, string | undefined>;
  auth: VPCLatticeAuth;
  body: unknown;
  method: AnyHTTPMethod;
  responseType: 'json';
  contentType: string;
  event: VPCLatticeEvent;
}

export type HTTPRequest<T extends TypeArgs<T, HTTPRequestTypes> = object> = HTTPRequestCore<
  TypeArg<T, 'path', HTTPRequestDefaults>,
  TypeArg<T, 'query', HTTPRequestDefaults>,
  Extract<TypeArg<T, 'auth', HTTPRequestDefaults>, VPCLatticeAuth>,
  TypeArg<T, 'body', HTTPRequestDefaults>,
  TypeArg<T, 'event', HTTPRequestDefaults>
>;

export type HTTPHandler<T extends TypeArgs<T, HTTPHandlerTypes> = object> = HTTPHandlerCore<
  TypeArg<T, 'path', HTTPHandlerDefaults>,
  TypeArg<T, 'query', HTTPHandlerDefaults>,
  Extract<TypeArg<T, 'auth', HTTPHandlerDefaults>, VPCLatticeAuth>,
  TypeArg<T, 'body', HTTPHandlerDefaults>,
  TypeArg<T, 'response', HTTPHandlerDefaults>,
  TypeArg<T, 'event', HTTPHandlerDefaults>
>;

export type HTTPMiddleware<T extends TypeArgs<T, HTTPHandlerTypes> = object> = HTTPMiddlewareCore<
  TypeArg<T, 'path', HTTPMiddlewareDefaults>,
  TypeArg<T, 'query', HTTPMiddlewareDefaults>,
  Extract<TypeArg<T, 'auth', HTTPMiddlewareDefaults>, VPCLatticeAuth>,
  TypeArg<T, 'body', HTTPMiddlewareDefaults>,
  TypeArg<T, 'response', HTTPMiddlewareDefaults>,
  TypeArg<T, 'event', HTTPMiddlewareDefaults>
>;

export type HTTPFilters<T extends TypeArgs<T, HTTPFiltersTypes> = object> = HTTPFiltersCore<
  Extract<TypeArg<T, 'pathPattern', HTTPFiltersDefaults>, string>,
  Extract<TypeArg<T, 'method', HTTPFiltersDefaults>, AnyHTTPMethod>,
  TypeArg<T, 'auth', HTTPFiltersDefaults>,
  TypeArg<T, 'event', HTTPFiltersDefaults>
>;

export type HTTPFilterInput<T extends TypeArgs<T, HTTPFilterInputTypes> = object> = HTTPFilterInputCore<
  TypeArg<T, 'event', HTTPFilterInputDefaults>,
  TypeArg<T, 'auth', HTTPFilterInputDefaults>
>;

export type RouteDefinition<T extends TypeArgs<T, RouteDefinitionTypes> = object> = RouteDefinitionCore<
  Extract<TypeArg<T, 'pathPattern', RouteDefinitionDefaults>, string>,
  TypeArg<T, 'path', { path: PathParams<Extract<TypeArg<T, 'pathPattern', RouteDefinitionDefaults>, string>> }>,
  TypeArg<T, 'query', RouteDefinitionDefaults>,
  Extract<TypeArg<T, 'auth', RouteDefinitionDefaults>, VPCLatticeAuth>,
  TypeArg<T, 'body', RouteDefinitionDefaults>,
  TypeArg<
    T,
    'response',
    { response: ResponseBody<Extract<TypeArg<T, 'responseType', RouteDefinitionDefaults>, ResponseKind>> }
  >,
  Extract<TypeArg<T, 'method', RouteDefinitionDefaults>, AnyHTTPMethod>,
  VPCLatticeAuth,
  Extract<TypeArg<T, 'responseType', RouteDefinitionDefaults>, ResponseKind>,
  Extract<TypeArg<T, 'contentType', RouteDefinitionDefaults>, string>,
  TypeArg<T, 'event', RouteDefinitionDefaults>
>;
