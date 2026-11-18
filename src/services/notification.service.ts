import { Types } from "mongoose";
import Notification from "../models/notification.model.js";
import AppError from "../utils/app-error.js";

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

  return notification;
};

export const getUserNotificationsService = async (userId: Types.ObjectId) => {
  const notifications = await Notification.find({
    userId,
  }).sort({ createdAt: -1 });

  return notifications;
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
