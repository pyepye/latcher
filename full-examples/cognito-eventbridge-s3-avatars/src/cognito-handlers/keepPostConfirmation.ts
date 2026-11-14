import { logger } from '@latcher/base';
import type { PostConfirmationRequest } from '@latcher/cognito';
import type { PostConfirmationTriggerEvent } from 'aws-lambda';

export async function keepPostConfirmation({
  event,
  triggerSource,
}: PostConfirmationRequest): Promise<PostConfirmationTriggerEvent> {
  logger.info({ message: 'No avatar change needed', userName: event.userName, triggerSource });

  return event;
}
