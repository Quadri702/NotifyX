import { Types } from "mongoose";
import type { INotification } from "../models/notification.model.js";
import Notification from "../models/notification.model.js";
import AppError from "../utils/app-error.js";
import notificationQueue from "../queues/notification.queue.js";

type NotificationStatus =
  | "pending"
  | "processing"
  | "sent"
  | "delivered"
  | "failed";

type NotificationChannel = "email" | "sms" | "push" | "in-app";

interface CreateNotificationInput {
  userId: Types.ObjectId;
  recipient: string;
  channel: NotificationChannel;
  subject?: string;
  message: string;
}

export const createNotificationService = async (
  input: CreateNotificationInput,
) => {
  const notification = await Notification.create({
    userId: input.userId,
    recipient: input.recipient,
    channel: input.channel,
    subject: input.subject,
    message: input.message,
    status: "pending",
    attempts: 0,
  });

  await notificationQueue.add(
    "send-notification",
    {
      notificationId: notification._id.toString(),
      channel: notification.channel,
    },
    {
      attempts: 5,
      backoff: {
        type: "custom",
        delay: 1000,
      },
    },
  );

  return notification;
};

export const getUserNotificationsService = async (
  userId: Types.ObjectId,
  page: number,
  limit: number,
  status?: NotificationStatus,
  channel?: NotificationChannel,
) => {
  const skip = (page - 1) * limit;

  const filter = {
    userId,
    ...(status && { status }),
    ...(channel && { channel }),
  };

  const [notifications, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),

    Notification.countDocuments(filter),
  ]);

  return {
    notifications,
    total,
  };
};

export const getNotificationByIdService = async (
  notificationId: string,
  userId: Types.ObjectId,
) => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw new AppError("Invalid notification ID", 400);
  }

  const notification = await Notification.findOne({
    _id: notificationId,
    userId,
  });

  if (!notification) {
    throw new AppError("Notification not found", 404);
  }

  return notification;
};
