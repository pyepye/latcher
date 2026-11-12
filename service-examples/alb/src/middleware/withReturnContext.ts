import type { HTTPMiddleware } from '@latcher/alb';
import { logger } from '@latcher/base';

export const withReturnContext: HTTPMiddleware<{ path: { returnId: string } }> = async (request, next) => {
  logger.info({
    message: 'Return note authorised',
    returnId: request.path.returnId,
    contentType: request.headers['content-type'],
  });

  return next(request);
};
