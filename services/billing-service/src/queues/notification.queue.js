import { Queue } from "bullmq";
import { getRedisConnectionOptions } from "../config/redis.js";

export const INVOICE_NOTIFICATION_QUEUE = "invoice-notifications";

let notificationQueue = null;

function getNotificationQueue() {
  if (!notificationQueue) {
    notificationQueue = new Queue(INVOICE_NOTIFICATION_QUEUE, {
      connection: getRedisConnectionOptions(),
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    });
  }
  return notificationQueue;
}

/**
 * Enqueue a BullMQ notification job after an invoice is created.
 * Uses deterministic jobId to prevent duplicate enqueueing for the same invoice.
 */
export async function enqueueInvoiceCreatedNotification(payload) {
  const queue = getNotificationQueue();
  const jobId = `invoice-created-${payload.invoiceId}`;

  await queue.add("invoice-created", payload, { jobId });
  console.log(`Queued notification job ${jobId} for user ${payload.userId}`);
}
