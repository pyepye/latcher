import type { Context } from 'aws-lambda';

import type { StandardSchemaV1 } from '@standard-schema/spec';

import type { TypeArg, TypeArgs } from '@latcher/base';
import type { MiddlewareCore } from '@latcher/base/internal';

import type { AuthPresetCore } from './auth.js';
import type { HTTPException } from './HTTPException.js';
import type { Html, htmlBrand } from './html.js';

// HTTP method types - more restrictive than aws-lambda's string for better type safety
export type HTTPMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD';
export type LowercaseHTTPMethod = 'get' | 'post' | 'put' | 'patch' | 'delete' | 'options' | 'head';
export type AnyHTTPMethod = HTTPMethod | LowercaseHTTPMethod;
export type BodyMethod = 'POST' | 'PUT' | 'PATCH';
export type NoBodyMethod = 'GET' | 'HEAD' | 'DELETE' | 'OPTIONS';

// The body a route without a bodySchema receives
export type DefaultBody<TMethod extends AnyHTTPMethod> = TMethod extends BodyMethod | Lowercase<BodyMethod>
  ? unknown
  : undefined;

type Characters<T extends string> = T extends `${infer Char}${infer Rest}` ? Char | Characters<Rest> : never;
type Letter = Characters<'abcdefghijklmnopqrstuvwxyz'>;
type Digit = Characters<'0123456789'>;
type ToNumber<T> = T extends `${infer TNumber extends number}` ? TNumber : never;

export type ErrorStatusCode = ToNumber<`${'4' | '5'}${Digit}${Digit}`>;

// Matches PARAM_NAME in PathRouter: an ASCII identifier
type ParamNameStart = Letter | Uppercase<Letter> | '_' | '$';
type ParamNameChar = ParamNameStart | Digit;

// Reads the param name from the start of the text after a ':'
type ReadParamName<T extends string, TName extends string = ''> = T extends `${infer Char}${infer Rest}`
  ? Char extends ParamNameChar
    ? ReadParamName<Rest, `${TName}${Char}`>
    : TName
  : TName;

// The text after each ':' in the path, where a param name should start
type AfterColons<T extends string> = T extends `${string}:${infer After}` ? After | AfterColons<After> : never;

type ParamNames<T extends string> =
  AfterColons<T> extends infer After extends string
    ? After extends `${ParamNameStart}${string}`
      ? ReadParamName<After>
      : never
    : never;

type HasUnnamedParam<T extends string> = true extends (
  AfterColons<T> extends infer After
    ? After extends `${ParamNameStart}${string}`
      ? false
      : true
    : never
)
  ? true
  : false;

// A path is accepted as is, unless a ':' in it has no param name. Then the error names the path
export type ValidPath<T extends string> =
  HasUnnamedParam<T> extends true ? `Path '${T}' has a ':' without a param name` : T;

export type PathParams<T extends string> = { [K in ParamNames<T>]: string };

export type { Html };

export type Bytes = Uint8Array | ArrayBuffer;

// An interface has no index signature, so only the first shape takes it. An object literal fails the first
// shape's excess property check, so the second takes it. An object with a statusCode must be an HTTPResponse.
// Html carries its brand, and bytes, a Map and a Set carry a Symbol.toStringTag, so neither shape takes them
export type JsonBody =
  | ({ statusCode?: never; readonly [htmlBrand]?: never; readonly [Symbol.toStringTag]?: never } & object)
  | {
      statusCode?: never;
      readonly [htmlBrand]?: never;
      readonly [Symbol.toStringTag]?: never;
      [key: string]: unknown;
    }
  | null
  | undefined;

export type ResponseKind = 'json' | 'html' | 'text' | 'binary';

interface ResponseBodies {
  json: JsonBody;
  html: Html;
  text: string;
  binary: Bytes;
}

export type ResponseBody<TKind extends ResponseKind = ResponseKind> = ResponseBodies[TKind];

type ContentTypeParameters = '' | `;${string}`;
type JsonContentType = `application/json${ContentTypeParameters}` | `${string}/${string}+json${ContentTypeParameters}`;
type IsJsonContentType<TContentType extends string> = Lowercase<TContentType> extends JsonContentType ? true : false;

// A content type that is not a literal cannot be checked, so it is accepted as it is
export type ValidContentType<TKind extends ResponseKind, TContentType extends string> = string extends TContentType
  ? TContentType
  : [TKind] extends ['json']
    ? IsJsonContentType<TContentType> extends true
      ? TContentType
      : `'${TContentType}' is not a JSON content type`
    : IsJsonContentType<TContentType> extends true
      ? `'${TContentType}' is a JSON content type, so it needs responseType 'json'`
      : TContentType;

type IsUnion<T, TAll = T> = T extends unknown ? ([TAll] extends [T] ? false : true) : never;

// For undefined or a union, TypeScript lets the handler return any body, but the route sends only one kind
export type OneKind<TKind extends ResponseKind> =
  true extends IsUnion<TKind>
    ? { responseType: 'responseType must name one kind: json, html, text or binary' }
    : unknown;

export type ResponseTypeOptionCore<TKind extends ResponseKind = ResponseKind, TContentType extends string = string> =
  | TKind
  | { type: TKind; contentType: ValidContentType<TKind, TContentType> };

// The value of a content-type header, whatever the letter case of its name
type ContentTypeHeader<THeaders> = {
  [K in keyof THeaders]: Lowercase<K & string> extends 'content-type' ? THeaders[K] : never;
}[keyof THeaders];

// A JSON content type needs a JSON body, and any other needs a string or bytes
export type BodyForHeaders<THeaders> = [ContentTypeHeader<THeaders>] extends [never]
  ? unknown
  : string extends ContentTypeHeader<THeaders>
    ? unknown
    : IsJsonContentType<ContentTypeHeader<THeaders> & string> extends true
      ? JsonBody
      : string | Bytes;

export type HandlerResponseCore<TResponse = JsonBody> = HTTPResponseCore<TResponse> | TResponse | HTTPException;

// Any value JSON can carry, because the default JSON error body sends it
export type ErrorContext =
  | string
  | number
  | boolean
  | null
  // Map, Set and bytes have a Symbol.toStringTag, so neither object shape takes them
  | ({ readonly [Symbol.toStringTag]?: never } & object)
  | { readonly [Symbol.toStringTag]?: never; [key: string]: unknown };

export interface ErrorInput {
  statusCode: ErrorStatusCode;
  statusText: string;
  message: string;
  context: ErrorContext | undefined;
}

type ErrorFunction<TBody> = (error: ErrorInput) => TBody | Promise<TBody>;

export interface ErrorFunctions {
  json?: ErrorFunction<ErrorContext>;
  html?: ErrorFunction<Html>;
  text?: ErrorFunction<string>;
}

// Checked on the matcher options rather than as a constraint on the kind, so an inline errors.html keeps its
// parameter types
export type HtmlMatcherErrors<TKind extends ResponseKind> = [TKind] extends ['html']
  ? { errors: { html: ErrorFunction<Html> } }
  : unknown;

// An HTML route needs errors.html, because no default error page could match a site
export type RouteKind<TErrors> = TErrors extends { html: ErrorFunction<Html> }
  ? ResponseKind
  : Exclude<ResponseKind, 'html'>;

export interface NormalizedHTTPEventCore<TAuth = unknown> {
  method: string;
  path: string;
  headers: Record<string, string | undefined>;
  multiValueHeaders: Record<string, string[] | undefined>;
  query: Record<string, string | undefined>;
  multiValueQuery: Record<string, string[] | undefined>;
  body: string | undefined;
  isBase64Encoded: boolean;
  auth: TAuth;
}

export interface FinalizedHTTPResponse {
  statusCode: number;
  body: string;
  headers?: Record<string, string>;
  isBase64Encoded: boolean;
}

export interface HTTPAdapterCore<TEvent, TResult, TAuth = unknown> {
  canHandleEvent(event: unknown): event is TEvent;
  normalize(event: TEvent): NormalizedHTTPEventCore<TAuth>;
  buildResult(response: FinalizedHTTPResponse, event: TEvent): TResult;
}

export interface HTTPRequestCore<
  TPath = Record<string, string>,
  TQuery = Record<string, string | undefined>,
  TAuth = unknown,
  TBody = unknown,
  TEvent = unknown,
> {
  method: string;
  path: TPath;
  rawPath: string;
  query: TQuery;
  multiValueQuery: Record<string, string[] | undefined>;
  body: TBody;
  rawBody: string | undefined;
  isBase64Encoded: boolean;
  auth: TAuth;
  headers: Record<string, string | undefined>;
  multiValueHeaders: Record<string, string[] | undefined>;
  event: TEvent;
  context: Context;
}

export interface HTTPResponseCore<T = unknown> {
  statusCode: number;
  body: T;
  headers?: Record<string, string>;
}

export interface HTTPFilterInputCore<TEvent = unknown, TAuth = unknown> {
  method: string;
  path: string;
  headers: Record<string, string | undefined>;
  multiValueHeaders: Record<string, string[] | undefined>;
  query: Record<string, string | undefined>;
  multiValueQuery: Record<string, string[] | undefined>;
  body: string | undefined;
  auth: TAuth;
  event: TEvent;
}

export interface HTTPFiltersCore<
  TPathString extends string = string,
  TMethod extends AnyHTTPMethod = AnyHTTPMethod,
  TAuth = unknown,
  TEvent = unknown,
> {
  method: TMethod;
  path: ValidPath<TPathString>;
  custom?: (input: HTTPFilterInputCore<TEvent, TAuth>) => boolean | Promise<boolean>;
}

declare const anyResponseKind: unique symbol;

// The default response type of HTTPMiddleware, for middleware that works on a route of any kind
export type AnyResponseKind = typeof anyResponseKind;

// Generic in the response, so the middleware can only answer with what next() gives it or an HTTPException
type AnyKindMiddleware<TRequest> = <TResponse>(
  request: TRequest,
  next: (request: unknown) => Promise<HandlerResponseCore<TResponse>>,
) => Promise<HandlerResponseCore<TResponse>>;

// Middleware that reads or builds a body names the response type, which ties it to routes of that kind
export type HTTPMiddlewareCore<
  TPath = Record<string, string>,
  TQuery = Record<string, unknown>,
  TAuth = unknown,
  TBody = unknown,
  TResponse = AnyResponseKind,
  TEvent = unknown,
> = [TResponse] extends [AnyResponseKind]
  ? AnyKindMiddleware<HTTPRequestCore<TPath, TQuery, TAuth, TBody, TEvent>>
  : MiddlewareCore<HTTPRequestCore<TPath, TQuery, TAuth, TBody, TEvent>, HandlerResponseCore<TResponse>>;

// A handler with no return statement returns Promise<void>, which is allowed only where the response can be undefined
type NoReturn<TResponse> = undefined extends TResponse ? Promise<void> : never;

export type HTTPHandlerCore<
  TPath = Record<string, string>,
  TQuery = Record<string, string | undefined>,
  TAuth = unknown,
  TBody = unknown,
  TResponse = JsonBody,
  TEvent = unknown,
> = (
  request: HTTPRequestCore<TPath, TQuery, TAuth, TBody, TEvent>,
) => Promise<HandlerResponseCore<TResponse>> | NoReturn<TResponse>;

// A route passed straight to route() with no responseType takes the matcher's kind
export interface RouteConfig<
  TPathString extends string = string,
  TPath = PathParams<TPathString>,
  TQuery = Record<string, string | undefined>,
  TAuth = unknown,
  TBody = unknown,
  TResponse = JsonBody,
  TMethod extends AnyHTTPMethod = AnyHTTPMethod,
  TRawAuth = TAuth,
  TKind extends ResponseKind = 'json',
  TContentType extends string = string,
  TEvent = unknown,
> {
  filters: HTTPFiltersCore<TPathString, TMethod, TRawAuth, TEvent>;
  auth?: AuthPresetCore<TRawAuth, TAuth>;
  responseType?: ResponseTypeOptionCore<TKind, TContentType>;
  handler: HTTPHandlerCore<TPath, TQuery, NoInfer<TAuth>, NoInfer<TBody>, NoInfer<TResponse>, TEvent>;
  middleware?: HTTPMiddlewareCore<TPath, TQuery, NoInfer<TAuth>, NoInfer<TBody>, NoInfer<TResponse>, TEvent>[];
  querySchema?: StandardSchemaV1<unknown, TQuery>;
  bodySchema?: StandardSchemaV1<unknown, TBody>;
  responseSchema?: StandardSchemaV1<unknown, TResponse>;
}

// A route value always names its kind, so a matcher with a different default still sends what its types say
export interface RouteDefinitionCore<
  TPathString extends string = string,
  TPath = PathParams<TPathString>,
  TQuery = Record<string, string | undefined>,
  TAuth = unknown,
  TBody = unknown,
  TResponse = JsonBody,
  TMethod extends AnyHTTPMethod = AnyHTTPMethod,
  TRawAuth = TAuth,
  TKind extends ResponseKind = 'json',
  TContentType extends string = string,
  TEvent = unknown,
> extends RouteConfig<
    TPathString,
    TPath,
    TQuery,
    TAuth,
    TBody,
    TResponse,
    TMethod,
    TRawAuth,
    TKind,
    TContentType,
    TEvent
  > {
  responseType: ResponseTypeOptionCore<TKind, TContentType>;
}

export interface HTTPRequestTypes {
  path?: unknown;
  query?: unknown;
  auth?: unknown;
  body?: unknown;
  event?: unknown;
}

interface HTTPRequestDefaults {
  path: Record<string, string>;
  query: Record<string, string | undefined>;
  auth: unknown;
  body: unknown;
  event: unknown;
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
  auth: unknown;
  body: unknown;
  response: AnyResponseKind;
  event: unknown;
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
  auth: unknown;
  event: unknown;
}

export interface HTTPFilterInputTypes {
  event?: unknown;
  auth?: unknown;
}

interface HTTPFilterInputDefaults {
  event: unknown;
  auth: unknown;
}

export interface RouteDefinitionTypes {
  pathPattern?: string;
  path?: unknown;
  query?: unknown;
  auth?: unknown;
  body?: unknown;
  response?: unknown;
  method?: AnyHTTPMethod;
  rawAuth?: unknown;
  responseType?: ResponseKind;
  contentType?: string;
  event?: unknown;
}

interface RouteDefinitionDefaults {
  pathPattern: string;
  query: Record<string, string | undefined>;
  auth: unknown;
  body: unknown;
  method: AnyHTTPMethod;
  responseType: 'json';
  contentType: string;
  event: unknown;
}

export interface HTTPResponseTypes {
  body?: unknown;
}

interface HTTPResponseDefaults {
  body: unknown;
}

interface HandlerResponseDefaults {
  body: JsonBody;
}

export interface ResponseTypeOptionTypes {
  type?: ResponseKind;
  contentType?: string;
}

interface ResponseTypeOptionDefaults {
  type: ResponseKind;
  contentType: string;
}

export interface NormalizedHTTPEventTypes {
  auth?: unknown;
}

interface NormalizedHTTPEventDefaults {
  auth: unknown;
}

export interface HTTPAdapterTypes {
  event: unknown;
  result: unknown;
  auth?: unknown;
}

export type HTTPRequest<T extends TypeArgs<T, HTTPRequestTypes> = object> = HTTPRequestCore<
  TypeArg<T, 'path', HTTPRequestDefaults>,
  TypeArg<T, 'query', HTTPRequestDefaults>,
  TypeArg<T, 'auth', HTTPRequestDefaults>,
  TypeArg<T, 'body', HTTPRequestDefaults>,
  TypeArg<T, 'event', HTTPRequestDefaults>
>;

export type HTTPHandler<T extends TypeArgs<T, HTTPHandlerTypes> = object> = HTTPHandlerCore<
  TypeArg<T, 'path', HTTPHandlerDefaults>,
  TypeArg<T, 'query', HTTPHandlerDefaults>,
  TypeArg<T, 'auth', HTTPHandlerDefaults>,
  TypeArg<T, 'body', HTTPHandlerDefaults>,
  TypeArg<T, 'response', HTTPHandlerDefaults>,
  TypeArg<T, 'event', HTTPHandlerDefaults>
>;

export type HTTPMiddleware<T extends TypeArgs<T, HTTPHandlerTypes> = object> = HTTPMiddlewareCore<
  TypeArg<T, 'path', HTTPMiddlewareDefaults>,
  TypeArg<T, 'query', HTTPMiddlewareDefaults>,
  TypeArg<T, 'auth', HTTPMiddlewareDefaults>,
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
  TypeArg<T, 'auth', RouteDefinitionDefaults>,
  TypeArg<T, 'body', RouteDefinitionDefaults>,
  TypeArg<
    T,
    'response',
    { response: ResponseBody<Extract<TypeArg<T, 'responseType', RouteDefinitionDefaults>, ResponseKind>> }
  >,
  Extract<TypeArg<T, 'method', RouteDefinitionDefaults>, AnyHTTPMethod>,
  TypeArg<T, 'rawAuth', { rawAuth: TypeArg<T, 'auth', RouteDefinitionDefaults> }>,
  Extract<TypeArg<T, 'responseType', RouteDefinitionDefaults>, ResponseKind>,
  Extract<TypeArg<T, 'contentType', RouteDefinitionDefaults>, string>,
  TypeArg<T, 'event', RouteDefinitionDefaults>
>;

export type HTTPResponse<T extends TypeArgs<T, HTTPResponseTypes> = object> = HTTPResponseCore<
  TypeArg<T, 'body', HTTPResponseDefaults>
>;

export type HandlerResponse<T extends TypeArgs<T, HTTPResponseTypes> = object> = HandlerResponseCore<
  TypeArg<T, 'body', HandlerResponseDefaults>
>;

export type ResponseTypeOption<T extends TypeArgs<T, ResponseTypeOptionTypes> = object> = ResponseTypeOptionCore<
  Extract<TypeArg<T, 'type', ResponseTypeOptionDefaults>, ResponseKind>,
  Extract<TypeArg<T, 'contentType', ResponseTypeOptionDefaults>, string>
>;

export type NormalizedHTTPEvent<T extends TypeArgs<T, NormalizedHTTPEventTypes> = object> = NormalizedHTTPEventCore<
  TypeArg<T, 'auth', NormalizedHTTPEventDefaults>
>;

export type HTTPAdapter<T extends TypeArgs<T, HTTPAdapterTypes>> = HTTPAdapterCore<
  TypeArg<T, 'event', HTTPAdapterTypes>,
  TypeArg<T, 'result', HTTPAdapterTypes>,
  TypeArg<T, 'auth', NormalizedHTTPEventDefaults>
>;
