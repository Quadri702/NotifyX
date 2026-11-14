import type { Types } from "mongoose";
import Notification from "../models/notification.model.js";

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
