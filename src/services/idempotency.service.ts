import { Types } from "mongoose";

import IdempotencyKey from "../models/idempotency-key.model.js";

interface ReserveIdempotencyKeyInput {
  userId: Types.ObjectId;
  key: string;
  requestHash: string;
}

export const reserveIdempotencyKeyService = async (
  input: ReserveIdempotencyKeyInput,
) => {
  try {
    const idempotencyRecord = await IdempotencyKey.create({
      userId: input.userId,
      key: input.key,
      requestHash: input.requestHash,
      status: "processing",
    });

    return {
      outcome: "reserved" as const,
      record: idempotencyRecord,
    };
  } catch (error) {
    const mongoError = error as { code?: number };

    if (mongoError.code !== 11000) {
      throw error;
    }

    const existingRecord = await IdempotencyKey.findOne({
      userId: input.userId,
      key: input.key,
    });

    if (!existingRecord) {
      throw error;
    }

    if (existingRecord.requestHash !== input.requestHash) {
      return {
        outcome: "conflict" as const,
        record: existingRecord,
      };
    }

    if (existingRecord.status === "processing") {
      return {
        outcome: "processing" as const,
        record: existingRecord,
      };
    }

    return {
      outcome: "completed" as const,
      record: existingRecord,
    };
  }
};

export const saveIdempotencyNotificationService = async (
  idempotencyRecordId: Types.ObjectId,
  notificationId: Types.ObjectId,
) => {
  return IdempotencyKey.findByIdAndUpdate(
    idempotencyRecordId,
    {
      notificationId,
    },
    {
      new: true,
    },
  );
};

export const completeIdempotencyKeyService = async (
  idempotencyRecordId: Types.ObjectId,
) => {
  return IdempotencyKey.findByIdAndUpdate(
    idempotencyRecordId,
    {
      status: "completed",
    },
    {
      new: true,
    },
  );
};
