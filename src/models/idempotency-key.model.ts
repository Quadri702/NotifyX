import { Schema, model, Types } from "mongoose";

interface IIdempotencyKey {
  userId: Types.ObjectId;
  key: string;
  requestHash: string;
  notificationId?: Types.ObjectId;
  status: "processing" | "completed";
}

const idempotencyKeySchema = new Schema<IIdempotencyKey>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    key: {
      type: String,
      required: true,
      trim: true,
    },
    requestHash: {
      type: String,
      required: true,
    },
    notificationId: {
      type: Schema.Types.ObjectId,
      ref: "Notification",
    },
    status: {
      type: String,
      enum: ["processing", "completed"],
      default: "processing",
    },
  },
  {
    timestamps: true,
  },
);

idempotencyKeySchema.index({ userId: 1, key: 1 }, { unique: true });

const IdempotencyKey = model<IIdempotencyKey>(
  "IdempotencyKey",
  idempotencyKeySchema,
);

export default IdempotencyKey;
