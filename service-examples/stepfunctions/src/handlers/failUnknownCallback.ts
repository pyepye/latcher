import { SendTaskFailureCommand } from '@aws-sdk/client-sfn';

import { isObject, logger } from '@latcher/base';
import { defineRoute } from '@latcher/stepfunctions';

import { sfnClient } from '../config.js';

// The fallback for callback tasks. It carries no custom filter and no eventSchema, so it takes any
// payload with a TaskToken that no more specific route claims, and fails the waiting state.
// The matcher tries the more specific routes first, whatever the registration order.
export const failUnknownCallback = defineRoute({
  filters: {
    taskToken: true,
  },
}).handle(async (request) => {
  const task = isObject(request.input) ? String(request.input.task) : 'unknown';

  logger.warn({
    message: 'Unknown callback task refused',
    task,
  });

  await sfnClient.send(
    new SendTaskFailureCommand({
      taskToken: request.taskToken,
      error: 'UnknownCallbackTask',
      cause: `No callback route handles ${task}`,
    }),
  );
});
