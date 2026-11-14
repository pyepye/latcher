import { logger } from '@latcher/base';
import type { CustomMessageRequest } from '@latcher/cognito';
import type { CustomMessageTriggerEvent } from 'aws-lambda';

import { uploadAvatarForUserName } from '../utils/gravatar.js';

export async function customMessageUpdateAttribute(request: CustomMessageRequest): Promise<CustomMessageTriggerEvent> {
  const { event } = request;
  const { userName } = event;
  const newEmail = event.request.userAttributes.email;
  if (newEmail) {
    // Fires while Cognito is sending the verification code, before the user has confirmed they own the new email.
    // If they never enter the code, the avatar will remain pinned to the unverified email until the next change.
    await uploadAvatarForUserName(newEmail, userName);
    logger.info({ message: 'Avatar updated for new email', userName });
  }

  return event;
}
