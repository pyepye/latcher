import { createCloudWatchLogsMatcher } from '@latcher/cloudwatch';

import { CHECKOUT_LOG_GROUP } from './config.js';
import { archivePaymentTraffic } from './handlers/archivePaymentTraffic.js';
import { escalateCheckoutFailure } from './handlers/escalateCheckoutFailure.js';
import { forwardAuditToSiem } from './handlers/forwardAuditToSiem.js';
import { indexCheckoutTraffic } from './handlers/indexCheckoutTraffic.js';
import { quarantineDeclinedPayment } from './handlers/quarantineDeclinedPayment.js';
import { logDelivery } from './middleware/logDelivery.js';

export const cloudwatchMatcher = createCloudWatchLogsMatcher({
  middleware: [logDelivery],
});

// escalateCheckoutFailure and indexCheckoutTraffic filter on different fields, so specificity cannot
// order them. Registration order decides which one takes a checkout error delivery.
cloudwatchMatcher
  .route(escalateCheckoutFailure)
  .dataMessage({ filters: { logGroup: CHECKOUT_LOG_GROUP }, handler: indexCheckoutTraffic })
  .route(quarantineDeclinedPayment)
  .route(archivePaymentTraffic)
  .route(forwardAuditToSiem);
