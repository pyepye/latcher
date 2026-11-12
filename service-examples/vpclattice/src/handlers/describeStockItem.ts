import { logger } from '@latcher/base';
import type { HTTPRequest, HTTPResponse } from '@latcher/vpclattice';
import { HTTP_STATUS_CODES } from '@latcher/vpclattice';

import { CORS_ALLOWED_HEADERS, PREFLIGHT_MAX_AGE_SECONDS, STOCK_ALLOWED_METHODS } from '../utils/constants.js';

// A registered OPTIONS route wins over the automatic CORS preflight for this path. The CORS
// headers are still added on top of whatever it returns.
export async function describeStockItem(
  request: HTTPRequest<{ path: { sku: string } }>,
): Promise<HTTPResponse<{ body: undefined }>> {
  logger.info({ message: 'Stock item options described', sku: request.path.sku });

  return {
    statusCode: HTTP_STATUS_CODES.NO_CONTENT,
    body: undefined,
    headers: {
      Allow: STOCK_ALLOWED_METHODS,
      'Access-Control-Allow-Methods': STOCK_ALLOWED_METHODS,
      'Access-Control-Allow-Headers': CORS_ALLOWED_HEADERS.join(', '),
      'Access-Control-Max-Age': String(PREFLIGHT_MAX_AGE_SECONDS),
    },
  };
}
