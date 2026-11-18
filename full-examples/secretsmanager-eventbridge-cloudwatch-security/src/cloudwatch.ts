import { createCloudWatchLogsMatcher } from '@latcher/cloudwatch';

import { ignoreControlMessage } from './cloudwatch-handlers/ignoreControlMessage.js';
import { reportFailedLogins } from './cloudwatch-handlers/reportFailedLogins.js';
import { logLogsInvocation } from './middleware/logInvocation.js';

export const cloudWatchLogsMatcher = createCloudWatchLogsMatcher({
  middleware: [logLogsInvocation],
});

cloudWatchLogsMatcher.route(reportFailedLogins).controlMessage({ filters: {}, handler: ignoreControlMessage });
