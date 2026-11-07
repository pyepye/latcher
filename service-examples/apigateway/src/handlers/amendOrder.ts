import { type APIGatewayAuth, type HTTPRequest, type HTTPResponse, NoContent } from '@latcher/apigateway';
import { logger } from '@latcher/base';

import type { TOrderAmendment } from '../utils/schemas.js';

// The general PATCH route. It shares its method and path with amendOrderOnFloor, so it is only
// reached once that route's custom filter has said no.
export async function amendOrder(
  request: HTTPRequest<{ path: { orderId: string }; auth: APIGatewayAuth; body: TOrderAmendment }>,
): Promise<HTTPResponse<{ body: undefined }>> {
  logger.info({ message: 'Order amended', orderId: request.path.orderId, status: request.body.status });

  return NoContent();
}
