import { type HTTPRequest, type HTTPResponse, NotFound, Ok } from '@latcher/alb';
import { logger } from '@latcher/base';

import { findOwn, RETURNS } from '../utils/returns.js';
import type { TReturnAmendment } from '../utils/schemas.js';

export async function amendReturn(
  request: HTTPRequest<{ path: { returnId: string }; body: TReturnAmendment }>,
): Promise<HTTPResponse<{ body: { returnId: string; units: number } }>> {
  const record = findOwn(RETURNS, request.path.returnId);
  if (!record) throw NotFound(`Return ${request.path.returnId} does not exist`);

  logger.info({ message: 'Return amended', returnId: record.returnId, units: request.body.units });

  return Ok({ returnId: record.returnId, units: record.units + request.body.units });
}
