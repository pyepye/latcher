import { createStepFunctionsMatcher } from '@latcher/stepfunctions';

import { approveFraudReview } from './handlers/approveFraudReview.js';
import { chargePayment } from './handlers/chargePayment.js';
import { failUnknownCallback } from './handlers/failUnknownCallback.js';
import { releaseStockHold } from './handlers/releaseStockHold.js';
import { reserveStock } from './handlers/reserveStock.js';
import { logTask } from './middleware/logTask.js';

export const stepFunctionsMatcher = createStepFunctionsMatcher({
  middleware: [logTask],
});

stepFunctionsMatcher
  .route(reserveStock)
  .route(chargePayment)
  .route(approveFraudReview)
  .route(releaseStockHold)
  .route(failUnknownCallback);
