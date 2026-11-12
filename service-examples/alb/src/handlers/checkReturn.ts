import { type HTTPRequest, type HTTPResponse, NotFound, Ok } from '@latcher/alb';
import { logger } from '@latcher/base';

import { RETURN_VERSION_HEADER } from '../utils/constants.js';
import { findOwn, RETURNS, type ReturnRecord } from '../utils/returns.js';

// Builds the same response the GET route does. The matcher drops the body and keeps the status and
// the headers, so a HEAD answers 200 with nothing in it.
export async function checkReturn(
  request: HTTPRequest<{ path: { returnId: string } }>,
): Promise<HTTPResponse<{ body: ReturnRecord }>> {
  const record = findOwn(RETURNS, request.path.returnId);
  if (!record) throw NotFound(`Return ${request.path.returnId} does not exist`);

  logger.info({ message: 'Return checked', returnId: record.returnId });

  return Ok(record, { [RETURN_VERSION_HEADER]: '3' });
}
