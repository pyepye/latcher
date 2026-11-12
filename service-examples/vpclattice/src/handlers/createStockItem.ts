import { logger } from '@latcher/base';
import { Conflict, Created, type HTTPRequest, type HTTPResponse } from '@latcher/vpclattice';

import { findOwn, STOCK, type StockItem } from '../utils/inventory.js';
import type { TNewStockItem } from '../utils/schemas.js';

export async function createStockItem(
  request: HTTPRequest<{ body: TNewStockItem }>,
): Promise<HTTPResponse<{ body: StockItem }>> {
  const { sku, description, quantity } = request.body;
  if (findOwn(STOCK, sku)) throw Conflict(`SKU ${sku} is already stocked`);

  logger.info({ message: 'Stock item created', sku, quantity });

  return Created({ sku, description, quantity, depot: 'leeds' });
}
