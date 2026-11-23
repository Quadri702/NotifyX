import { Worker } from "bullmq";

import redisConnection from "../config/queue.js";
import Notification from "../models/notification.model.js";

const notificationWorker = new Worker(
  "notification-queue",
  async (job) => {
    const { notificationId } = job.data;

    const notification = await Notification.findById(notificationId);

    if (!notification) {
      throw new Error("Notification not found");
    }

    notification.status = "processing";
    notification.attempts += 1;
    await notification.save();

    console.log("Notification retrieved successfully");
    console.log("Recipient:", notification.recipient);
    console.log("Channel:", notification.channel);
    console.log("Message:", notification.message);

    notification.status = "sent";
    await notification.save();

    return {
      success: true,
      notificationId: notification._id.toString(),
    };
  },
  {
    connection: redisConnection,
  },
);

notificationWorker.on("completed", (job) => {
  console.log(`Job ${job.id} completed successfully`);
});

notificationWorker.on("failed", async (job, error) => {
  console.error(`Job ${job?.id} failed:`, error.message);

  if (!job) {
    return;
  }

  const { notificationId } = job.data;

  if (job.attemptsMade >= (job.opts.attempts ?? 1)) {
    await Notification.findByIdAndUpdate(notificationId, {
      status: "failed",
    });
  }
});

export default notificationWorker;
