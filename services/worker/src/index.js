import "dotenv/config";
import { Worker } from "bullmq";
import { Emitter } from "@socket.io/redis-emitter";
import mongoose from "mongoose";
import connectDatabase from "./config/db.js";
import { createRedisClient, getRedisConnectionOptions } from "./config/redis.js";
import Notification from "./models/notification.model.js";

const INVOICE_NOTIFICATION_QUEUE = "invoice-notifications";

await connectDatabase();

const emitterRedisClient = createRedisClient();
const socketEmitter = new Emitter(emitterRedisClient);

/**
 * Process invoice-created jobs idempotently:
 * 1. Check if a notification already exists for (userId, invoiceId) so retries never duplicate.
 * 2. Save notification to MongoDB.
 * 3. Emit Socket.IO event to the authenticated user's private room.
 */
async function processNotificationJob(job) {
  const { userId, invoiceId, invoiceNumber, customerName, totalAmount } = job.data || {};

  if (!userId || !invoiceId || !invoiceNumber) {
    throw new Error(`Invalid job payload for job ${job.id}`);
  }

  console.log(
    `[Worker] Processing job=${job.id} (attempt ${job.attemptsMade + 1}) for invoice=${invoiceNumber}`
  );

  const existing = await Notification.findOne({ userId, invoiceId });
  if (existing) {
    console.log(
      `[Worker] Notification already exists for invoice=${invoiceNumber}; skipping duplicate on retry`
    );
    return { skipped: true, notificationId: String(existing._id) };
  }

  let notification;
  try {
    const formattedTotal =
      typeof totalAmount === "number" ? totalAmount.toFixed(2) : String(totalAmount ?? "0.00");

    notification = await Notification.create({
      userId,
      invoiceId,
      invoiceNumber,
      title: "Invoice created successfully",
      message: `${invoiceNumber} for ${customerName || "Customer"} ($${formattedTotal})`,
      isRead: false,
    });
  } catch (error) {
    if (error.code === 11000) {
      console.log(
        `[Worker] Duplicate notification race prevented for invoice=${invoiceNumber}`
      );
      return { skipped: true };
    }
    throw error;
  }

  socketEmitter.to(`user:${userId}`).emit("notification:new", {
    _id: notification._id,
    userId: notification.userId,
    invoiceId: notification.invoiceId,
    invoiceNumber: notification.invoiceNumber,
    title: notification.title,
    message: notification.message,
    isRead: notification.isRead,
    createdAt: notification.createdAt,
  });

  console.log(
    `[Worker] Saved notification ${notification._id} and emitted to user:${userId}`
  );

  return { notificationId: String(notification._id) };
}

const worker = new Worker(INVOICE_NOTIFICATION_QUEUE, processNotificationJob, {
  connection: getRedisConnectionOptions(),
  concurrency: 5,
});

worker.on("completed", (job, result) => {
  console.log(`[Worker] Job ${job.id} completed`, result);
});

worker.on("failed", (job, err) => {
  console.error(
    `[Worker] Job ${job?.id} failed (attempt ${job?.attemptsMade}): ${err.message}`
  );
});

worker.on("error", (err) => {
  console.error("[Worker] Worker error:", err.message);
});

async function shutdown(signal) {
  console.log(`[Worker] Received ${signal}, shutting down gracefully...`);
  await worker.close();
  await emitterRedisClient.quit();
  await mongoose.disconnect();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

console.log(`worker listening on BullMQ queue "${INVOICE_NOTIFICATION_QUEUE}"`);
