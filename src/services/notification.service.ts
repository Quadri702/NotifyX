import mongoose, { Types } from "mongoose";
import type { INotification } from "../models/notification.model.js";
import Notification from "../models/notification.model.js";
import OutboxEvent from "../models/outbox-event.model.js";
import AppError from "../utils/app-error.js";
import User from "../models/user.model.js";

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
  scheduledAt?: Date;
}

export const checkNotificationPreferenceService = async (
  userId: Types.ObjectId,
  channel: NotificationChannel,
): Promise<void> => {
  const user = await User.findById(userId).select("preferences");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const preferenceKey = channel === "in-app" ? "inApp" : channel;

  if (!user.preferences[preferenceKey]) {
    throw new AppError(`You have disabled ${channel} notifications`, 403);
  }
};

export const createNotificationService = async (
  input: CreateNotificationInput,
) => {
  const session = await mongoose.startSession();

  try {
    const notification = await session.withTransaction(async () => {
      const [createdNotification] = await Notification.create(
        [
          {
            userId: input.userId,
            recipient: input.recipient,
            channel: input.channel,
            subject: input.subject,
            message: input.message,
            status: "pending",
            attempts: 0,
            scheduledAt: input.scheduledAt,
          },
        ],
        { session },
      );

      if (!createdNotification) {
        throw new AppError("Failed to create notification", 500);
      }

      await OutboxEvent.create(
        [
          {
            eventType: "notification.created",
            payload: {
              notificationId: createdNotification._id,
              channel: createdNotification.channel,
              scheduledAt: createdNotification.scheduledAt,
            },
            status: "pending",
          },
        ],
        { session },
      );

      return createdNotification;
    });

    if (!notification) {
      throw new AppError("Notification transaction failed", 500);
    }

    return notification;
  } finally {
    await session.endSession();
  }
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

export const getInAppNotificationsService = async (
  userId: Types.ObjectId,
  page: number,
  limit: number,
  isRead?: boolean,
) => {
  const skip = (page - 1) * limit;

  const filter = {
    userId,
    channel: "in-app" as const,
    ...(isRead !== undefined && { isRead }),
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

export const getUnreadInAppNotificationCountService = async (
  userId: Types.ObjectId,
) => {
  return Notification.countDocuments({
    userId,
    channel: "in-app",
    isRead: { $ne: true },
  });
};

export const markInAppNotificationAsReadService = async (
  notificationId: string,
  userId: Types.ObjectId,
) => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw new AppError("Invalid notification ID", 400);
  }

  const notification = await Notification.findOne({
    _id: notificationId,
    userId,
    channel: "in-app",
  });

  if (!notification) {
    throw new AppError("In-app notification not found", 404);
  }

  if (!notification.isRead) {
    notification.isRead = true;
    notification.readAt = new Date();

    await notification.save();
  }

  return notification;
};

export const getNotificationAnalyticsService = async (
  userId: Types.ObjectId,
  startDate?: Date,
  endDate?: Date,
) => {
  const match: {
    userId: Types.ObjectId;
    createdAt?: {
      $gte?: Date;
      $lte?: Date;
    };
  } = {
    userId,
  };

  if (startDate || endDate) {
    match.createdAt = {};

    if (startDate) {
      match.createdAt.$gte = startDate;
    }

    if (endDate) {
      match.createdAt.$lte = endDate;
    }
  }

  const [overview] = await Notification.aggregate([
    {
      $match: match,
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        sent: {
          $sum: { $cond: [{ $eq: ["$status", "sent"] }, 1, 0] },
        },
        delivered: {
          $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] },
        },
        failed: {
          $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] },
        },
        pending: {
          $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
        },
        processing: {
          $sum: { $cond: [{ $eq: ["$status", "processing"] }, 1, 0] },
        },
      },
    },
    {
      $project: {
        _id: 0,
        total: 1,
        sent: 1,
        delivered: 1,
        successful: { $add: ["$sent", "$delivered"] },
        failed: 1,
        pending: 1,
        processing: 1,
        successRate: {
          $cond: [
            { $gt: ["$total", 0] },
            {
              $multiply: [
                { $divide: [{ $add: ["$sent", "$delivered"] }, "$total"] },
                100,
              ],
            },
            0,
          ],
        },
        failureRate: {
          $cond: [
            { $gt: ["$total", 0] },
            { $multiply: [{ $divide: ["$failed", "$total"] }, 100] },
            0,
          ],
        },
      },
    },
  ]);

  return (
    overview ?? {
      total: 0,
      sent: 0,
      delivered: 0,
      successful: 0,
      failed: 0,
      pending: 0,
      processing: 0,
      successRate: 0,
      failureRate: 0,
    }
  );
};
