import { Schema, model, Types } from "mongoose";

type NotificationChannel = "email" | "sms" | "push" | "in-app";

type NotificationStatus =
  | "pending"
  | "processing"
  | "sent"
  | "delivered"
  | "failed";

export interface INotification {
  userId: Types.ObjectId;
  recipient: string;
  channel: NotificationChannel;
  subject?: string;
  message: string;
  status: NotificationStatus;
  attempts: number;
  providerMessageId?: string;
  scheduledAt?: Date;
  isRead: boolean;
  readAt?: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    recipient: {
      type: String,
      required: true,
      trim: true,
    },

    channel: {
      type: String,
      enum: ["email", "sms", "push", "in-app"],
      required: true,
    },

    subject: {
      type: String,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ["pending", "processing", "sent", "delivered", "failed"],
      default: "pending",
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    providerMessageId: {
      type: String,
    },

    scheduledAt: {
      type: Date,
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

const Notification = model<INotification>("Notification", notificationSchema);

export default Notification;
