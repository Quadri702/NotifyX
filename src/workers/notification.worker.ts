import { UnrecoverableError, Worker } from "bullmq";
import redisConnection from "../config/queue.js";
import Notification from "../models/notification.model.js";
import { sendEmailService } from "../services/email.service.js";
import { sendSmsService } from "../services/sms.service.js";
import { sendPushService } from "../services/push.service.js";
import notificationDLQ from "../queues/notification-dlq.queue.js";
import NotificationFailure from "../models/notification-failure.model.js";
import { redisPublisher } from "../config/redis.js";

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

    if (notification.channel === "in-app") {
      notification.isRead = false;
      notification.readAt = undefined;
      notification.status = "delivered";
    } else if (notification.channel === "email") {
      if (!notification.subject) {
        throw new Error("Email subject is required");
      }

      const emailResult = await sendEmailService({
        recipient: notification.recipient,
        subject: notification.subject,
        message: notification.message,
      });

      if (!emailResult) {
        throw new Error("Email provider returned no result");
      }

      notification.providerMessageId = emailResult.id;
      notification.status = "sent";
    } else if (notification.channel === "sms") {
      const smsResult = await sendSmsService({
        recipient: notification.recipient,
        message: notification.message,
      });

      notification.providerMessageId = smsResult.sid;
      notification.status = "sent";
    } else if (notification.channel === "push") {
      if (!notification.subject) {
        throw new Error("Push notification title is required");
      }

      const pushResult = await sendPushService({
        recipient: notification.recipient,
        title: notification.subject,
        message: notification.message,
      });

      notification.providerMessageId = pushResult;
      notification.status = "sent";
    } else {
      throw new UnrecoverableError("Unsupported notification channel");
    }

    await notification.save();

    if (notification.channel === "in-app") {
      const userId = notification.userId.toString();

      const subscriberCount = await redisPublisher.publish(
        "notifyx:notifications",
        JSON.stringify({
          userId,
          notification: notification.toObject(),
        }),
      );

      console.log("Real-time notification published:", {
        userId,
        subscriberCount,
      });
    }

    return {
      success: true,
      notificationId: notification._id.toString(),
    };
  },
  {
    connection: redisConnection,
    settings: {
      backoffStrategy: (attemptsMade, type) => {
        if (type !== "custom") {
          return -1;
        }

        const exponentialDelay = 1000 * 2 ** (attemptsMade - 1);

        const jitteredDelay = exponentialDelay * (0.5 + Math.random() * 0.5);

        return Math.floor(Math.min(jitteredDelay, 30000));
      },
    },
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

  const { notificationId, channel } = job.data;

  const isPermanentFailure = error instanceof UnrecoverableError;

  const attemptsExhausted = job.attemptsMade >= (job.opts.attempts ?? 1);

  if (isPermanentFailure || attemptsExhausted) {
    await Notification.findByIdAndUpdate(notificationId, {
      status: "failed",
    });

    await notificationDLQ.add("failed-notification", {
      originalJobId: job.id,
      notificationId,
      originalJobData: job.data,
      channel,
      failureReason: error.message,
      attemptsMade: job.attemptsMade,
      failedAt: new Date(),
    });

    await NotificationFailure.create({
      notificationId,
      originalJobId: job.id,
      channel,
      failureReason: error.message,
      attemptsMade: job.attemptsMade,
      failedAt: new Date(),
    });
  }
});

export default notificationWorker;
