import { type HTTPRequest, type HTTPResponse, Ok } from '@latcher/apigateway';
import { logger } from '@latcher/base';

import { CORS_ALLOWED_HEADERS, CORS_MAX_AGE_SECONDS } from '../utils/constants.js';

// A registered OPTIONS route answers the preflight itself, ahead of the automatic CORS reply the
// matcher would otherwise send for this path.
export async function describeStockOptions(
  request: HTTPRequest<{ path: { sku: string } }>,
): Promise<HTTPResponse<{ body: { sku: string } }>> {
  logger.info({ message: 'Stock options described', sku: request.path.sku });

  const methods = 'GET, HEAD, PUT, PATCH, DELETE, OPTIONS';

  return Ok(
    { sku: request.path.sku },
    {
      Allow: methods,
      'Access-Control-Allow-Methods': methods,
      'Access-Control-Allow-Headers': [...CORS_ALLOWED_HEADERS, 'authorization'].join(', '),
      'Access-Control-Max-Age': String(CORS_MAX_AGE_SECONDS),
    },
  );
}
