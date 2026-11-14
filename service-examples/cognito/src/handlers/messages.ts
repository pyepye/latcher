import { logger } from '@latcher/base';
import type { CustomMessageRequest } from '@latcher/cognito';
import { defineRoute } from '@latcher/cognito';
import type { CustomMessageTriggerEvent } from 'aws-lambda';

export const logResetMessage = defineRoute({
  filters: { triggerSource: 'CustomMessage_ForgotPassword' },
}).handle(async ({ event }) => {
  logger.info({ message: 'Reset message left in place', userName: event.userName });

  return event;
});

// The family method catches every other message source, and returning the event untouched leaves
// Cognito's own wording in place.
export async function logDefaultMessage({
  event,
  triggerSource,
}: CustomMessageRequest): Promise<CustomMessageTriggerEvent> {
  logger.info({ message: 'Cognito default message left in place', userName: event.userName, triggerSource });

  return event;
}
