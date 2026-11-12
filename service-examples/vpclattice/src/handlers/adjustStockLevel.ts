import { logger } from '@latcher/base';
import { type HTTPRequest, type HTTPResponse, NotFound, Ok } from '@latcher/vpclattice';

import { findOwn, STOCK } from '../utils/inventory.js';
import type { TStockAdjustment } from '../utils/schemas.js';

export async function adjustStockLevel(
  request: HTTPRequest<{ path: { sku: string }; body: TStockAdjustment }>,
): Promise<HTTPResponse<{ body: { sku: string; quantity: number } }>> {
  const item = findOwn(STOCK, request.path.sku);
  if (!item) throw NotFound(`SKU ${request.path.sku} is not stocked`);

  logger.info({ message: 'Stock adjusted', sku: item.sku, delta: request.body.delta });

  return Ok({ sku: item.sku, quantity: item.quantity + request.body.delta });
}
