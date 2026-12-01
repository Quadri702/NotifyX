import { Schema, model, Types } from "mongoose";

interface IOutboxEvent {
  eventType: string;
  payload: {
    notificationId: Types.ObjectId;
    channel: "email" | "sms" | "push" | "in-app";
    scheduledAt?: Date;
  };
  status: "pending" | "processing" | "published";
  publishedAt?: Date;
  processingAt?: Date;
  lastError?: string;
}

const outboxEventSchema = new Schema<IOutboxEvent>(
  {
    eventType: {
      type: String,
      required: true,
    },
    payload: {
      notificationId: {
        type: Schema.Types.ObjectId,
        ref: "Notification",
        required: true,
      },
      channel: {
        type: String,
        enum: ["email", "sms", "push", "in-app"],
        required: true,
      },
      scheduledAt: {
        type: Date,
      },
    },
    status: {
      type: String,
      enum: ["pending", "processing", "published"],
      default: "pending",
    },
    publishedAt: {
      type: Date,
    },
    processingAt: {
      type: Date,
    },
    lastError: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

outboxEventSchema.index({ status: 1, createdAt: 1 });

const OutboxEvent = model<IOutboxEvent>("OutboxEvent", outboxEventSchema);

export default OutboxEvent;
