import { type AuthOf, type HTTPRequest, type HTTPResponse, NotFound, Ok } from '@latcher/apigateway';
import { logger } from '@latcher/base';

import type { stockAdjustmentAuth } from '../utils/auth.js';
import type { TStockAdjustment } from '../utils/schemas.js';
import { findOwn, STOCK } from '../utils/warehouse.js';

// Behind the HTTP API's simple-response authorizer, which answers with a boolean and no context.
export async function adjustStock(
  request: HTTPRequest<{ path: { sku: string }; auth: AuthOf<typeof stockAdjustmentAuth>; body: TStockAdjustment }>,
): Promise<HTTPResponse<{ body: { sku: string; quantity: number } }>> {
  const record = findOwn(STOCK, request.path.sku);
  if (!record) throw NotFound(`SKU ${request.path.sku} is not stocked`);

  logger.info({
    message: 'Stock adjusted',
    sku: record.sku,
    delta: request.body.delta,
    reason: request.body.reason,
    auth: request.auth,
  });

  return Ok({ sku: record.sku, quantity: record.quantity + request.body.delta });
}
