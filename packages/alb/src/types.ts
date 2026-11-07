import type { ALBEvent } from 'aws-lambda';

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

export interface HTTPRequestTypes {
  path?: unknown;
  query?: unknown;
  auth?: undefined;
  body?: unknown;
  event?: unknown;
}

interface HTTPRequestDefaults {
  path: Record<string, string>;
  query: Record<string, string | undefined>;
  auth: undefined;
  body: unknown;
  event: ALBEvent;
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
  auth: undefined;
  body: unknown;
  response: AnyResponseKind;
  event: ALBEvent;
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
  auth: undefined;
  event: ALBEvent;
}

export interface HTTPFilterInputTypes {
  event?: unknown;
  auth?: unknown;
}

interface HTTPFilterInputDefaults {
  event: ALBEvent;
  auth: undefined;
}

export interface RouteDefinitionTypes {
  pathPattern?: string;
  path?: unknown;
  query?: unknown;
  auth?: undefined;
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
  auth: undefined;
  body: unknown;
  method: AnyHTTPMethod;
  responseType: 'json';
  contentType: string;
  event: ALBEvent;
}

export type HTTPRequest<T extends TypeArgs<T, HTTPRequestTypes> = object> = HTTPRequestCore<
  TypeArg<T, 'path', HTTPRequestDefaults>,
  TypeArg<T, 'query', HTTPRequestDefaults>,
  Extract<TypeArg<T, 'auth', HTTPRequestDefaults>, undefined>,
  TypeArg<T, 'body', HTTPRequestDefaults>,
  TypeArg<T, 'event', HTTPRequestDefaults>
>;

export type HTTPHandler<T extends TypeArgs<T, HTTPHandlerTypes> = object> = HTTPHandlerCore<
  TypeArg<T, 'path', HTTPHandlerDefaults>,
  TypeArg<T, 'query', HTTPHandlerDefaults>,
  Extract<TypeArg<T, 'auth', HTTPHandlerDefaults>, undefined>,
  TypeArg<T, 'body', HTTPHandlerDefaults>,
  TypeArg<T, 'response', HTTPHandlerDefaults>,
  TypeArg<T, 'event', HTTPHandlerDefaults>
>;

export type HTTPMiddleware<T extends TypeArgs<T, HTTPHandlerTypes> = object> = HTTPMiddlewareCore<
  TypeArg<T, 'path', HTTPMiddlewareDefaults>,
  TypeArg<T, 'query', HTTPMiddlewareDefaults>,
  Extract<TypeArg<T, 'auth', HTTPMiddlewareDefaults>, undefined>,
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
  Extract<TypeArg<T, 'auth', RouteDefinitionDefaults>, undefined>,
  TypeArg<T, 'body', RouteDefinitionDefaults>,
  TypeArg<
    T,
    'response',
    { response: ResponseBody<Extract<TypeArg<T, 'responseType', RouteDefinitionDefaults>, ResponseKind>> }
  >,
  Extract<TypeArg<T, 'method', RouteDefinitionDefaults>, AnyHTTPMethod>,
  undefined,
  Extract<TypeArg<T, 'responseType', RouteDefinitionDefaults>, ResponseKind>,
  Extract<TypeArg<T, 'contentType', RouteDefinitionDefaults>, string>,
  TypeArg<T, 'event', RouteDefinitionDefaults>
>;
