import type { HTTPRequest, HTTPResponse } from '@latcher/alb';
import { HTTP_STATUS_CODES } from '@latcher/alb';
import { logger } from '@latcher/base';

// A registered OPTIONS route wins over the automatic CORS preflight for this path. The CORS
// headers are still added on top of whatever it returns.
export async function describeReturn(
  request: HTTPRequest<{ path: { returnId: string } }>,
): Promise<HTTPResponse<{ body: undefined }>> {
  logger.info({ message: 'Return options described', returnId: request.path.returnId });

  return {
    statusCode: HTTP_STATUS_CODES.NO_CONTENT,
    body: undefined,
    headers: { Allow: 'GET, HEAD, PATCH, DELETE, OPTIONS' },
  };
}
