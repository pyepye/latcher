import { createKinesisMatcher } from '@latcher/kinesis';

import { flagHighValueOrder } from './handlers/flagHighValueOrder.js';
import { processOrder } from './handlers/processOrder.js';
import { quarantineDevice } from './handlers/quarantineDevice.js';
import { recordDeviceReading } from './handlers/recordDeviceReading.js';
import { logRecord } from './middleware/logRecord.js';

export const kinesisMatcher = createKinesisMatcher({
  batchItemFailures: true,
  middleware: [logRecord],
});

// flagHighValueOrder filters on a custom function and processOrder on a partition key, so specificity
// cannot order them. Registration order decides which one takes a high value customer order.
kinesisMatcher.route(flagHighValueOrder).route(processOrder).route(quarantineDevice).route(recordDeviceReading);
