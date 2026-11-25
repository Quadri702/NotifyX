import { Schema, model, Types } from "mongoose";

interface INotificationFailure {
  notificationId: Types.ObjectId;
  originalJobId?: string;
  channel: "email" | "sms" | "push" | "in-app";
  failureReason: string;
  attemptsMade: number;
  failedAt: Date;
}

const notificationFailureSchema = new Schema<INotificationFailure>(
  {
    notificationId: {
      type: Schema.Types.ObjectId,
      ref: "Notification",
      required: true,
    },
    originalJobId: {
      type: String,
    },
    channel: {
      type: String,
      enum: ["email", "sms", "push", "in-app"],
      required: true,
    },
    failureReason: {
      type: String,
      required: true,
    },
    attemptsMade: {
      type: Number,
      required: true,
      min: 1,
    },
    failedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

const NotificationFailure = model<INotificationFailure>(
  "NotificationFailure",
  notificationFailureSchema,
);

export default NotificationFailure;
