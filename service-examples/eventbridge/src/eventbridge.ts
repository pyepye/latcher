import { createEventBridgeMatcher } from '@latcher/eventbridge';

import { archivePartnerOrder } from './handlers/archivePartnerOrder.js';
import { dispatchShipment } from './handlers/dispatchShipment.js';
import { flagHighValueOrder } from './handlers/flagHighValueOrder.js';
import { mirrorOrderUpdate } from './handlers/mirrorOrderUpdate.js';
import { processOrder } from './handlers/processOrder.js';
import { routeToLeedsWarehouse } from './handlers/routeToLeedsWarehouse.js';
import { settlePaymentLedger } from './handlers/settlePaymentLedger.js';
import { updateOrder } from './handlers/updateOrder.js';
import { logEvent } from './middleware/logEvent.js';

export const eventBridgeMatcher = createEventBridgeMatcher({
  middleware: [logEvent],
});

eventBridgeMatcher
  .route(flagHighValueOrder)
  .route(processOrder)
  .route(archivePartnerOrder)
  .route(mirrorOrderUpdate)
  .route(updateOrder)
  .route(routeToLeedsWarehouse)
  .route(dispatchShipment)
  .route(settlePaymentLedger);
