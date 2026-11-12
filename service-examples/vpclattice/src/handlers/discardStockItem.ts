import { logger } from '@latcher/base';
import { Conflict, type HTTPRequest, type HTTPResponse, NoContent, NotFound } from '@latcher/vpclattice';

import { findOwn, STOCK } from '../utils/inventory.js';

// A SKU can only be discarded once its stock is down to nothing, so a SKU that still holds units
// answers 409.
export async function discardStockItem(
  request: HTTPRequest<{ path: { sku: string } }>,
): Promise<HTTPResponse<{ body: undefined }>> {
  const item = findOwn(STOCK, request.path.sku);
  if (!item) throw NotFound(`SKU ${request.path.sku} is not stocked`);

  if (item.quantity > 0) {
    throw Conflict(`SKU ${item.sku} still holds ${item.quantity} units`);
  }

  logger.info({ message: 'Stock item discarded', sku: item.sku });

  return NoContent();
}
