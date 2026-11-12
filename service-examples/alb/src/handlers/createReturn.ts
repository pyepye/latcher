import { Conflict, Created, type HTTPRequest, type HTTPResponse } from '@latcher/alb';
import { logger } from '@latcher/base';

import { findOwn, RETURNS, type ReturnRecord } from '../utils/returns.js';
import type { TNewReturn } from '../utils/schemas.js';

export async function createReturn(
  request: HTTPRequest<{ body: TNewReturn }>,
): Promise<HTTPResponse<{ body: ReturnRecord }>> {
  const { returnId, orderId, units } = request.body;
  if (findOwn(RETURNS, returnId)) throw Conflict(`Return ${returnId} already exists`);

  logger.info({ message: 'Return created', returnId, units });

  return Created({ returnId, orderId, carrier: 'dpd', units, state: 'open' as const });
}
