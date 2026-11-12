import { logger } from '@latcher/base';
import { type HTTPRequest, type HTTPResponse, NotFound, Ok } from '@latcher/vpclattice';

import { STOCK_VERSION_HEADER } from '../utils/constants.js';
import { findOwn, STOCK, type StockItem } from '../utils/inventory.js';

// Builds the same response the GET route does. The matcher drops the body and keeps the status and
// the headers, so a HEAD answers 200 with nothing in it.
export async function headStockItem(
  request: HTTPRequest<{ path: { sku: string } }>,
): Promise<HTTPResponse<{ body: StockItem }>> {
  const item = findOwn(STOCK, request.path.sku);
  if (!item) throw NotFound(`SKU ${request.path.sku} is not stocked`);

  logger.info({ message: 'Stock item checked', sku: item.sku });

  return Ok(item, { [STOCK_VERSION_HEADER]: '4' });
}
