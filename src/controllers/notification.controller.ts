import type { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import {
  createNotificationService,
  getUserNotificationsService,
  getNotificationByIdService,
  checkNotificationPreferenceService,
  getInAppNotificationsService,
  getUnreadInAppNotificationCountService,
  markInAppNotificationAsReadService,
  getNotificationAnalyticsService,
} from "../services/notification.service.js";
import {
  reserveIdempotencyKeyService,
  saveIdempotencyNotificationService,
  completeIdempotencyKeyService,
} from "../services/idempotency.service.js";
import { generateRequestHash } from "../utils/request-hash.js";
import AppError from "../utils/app-error.js";

export const createNotification = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const idempotencyKey = req.get("Idempotency-Key")?.trim();

    if (!idempotencyKey) {
      throw new AppError("Idempotency-Key header is required", 400);
    }

    if (idempotencyKey.length > 255) {
      throw new AppError("Idempotency-Key must not exceed 255 characters", 400);
    }

    const userId = new Types.ObjectId(req.userId);
    const { recipient, channel, subject, message, scheduledAt } = req.body;

    let scheduledAtDate: Date | undefined;

    if (scheduledAt !== undefined) {
      if (
        typeof scheduledAt !== "string" ||
        !/(Z|[+-]\d{2}:\d{2})$/i.test(scheduledAt)
      ) {
        throw new AppError(
          "scheduledAt must be a valid date string with an explicit timezone",
          400,
        );
      }

      const parsedDate = new Date(scheduledAt);

      if (Number.isNaN(parsedDate.getTime())) {
        throw new AppError("scheduledAt must be a valid date", 400);
      }

      if (parsedDate.getTime() <= Date.now()) {
        throw new AppError("scheduledAt must be in the future", 400);
      }

      scheduledAtDate = parsedDate;
    }

    await checkNotificationPreferenceService(userId, channel);

    const requestHash = generateRequestHash({
      recipient,
      channel,
      subject: subject ?? null,
      message,
      scheduledAt: scheduledAtDate?.toISOString() ?? null,
    });

    const reservation = await reserveIdempotencyKeyService({
      userId,
      key: idempotencyKey,
      requestHash,
    });

    if (reservation.outcome === "conflict") {
      throw new AppError(
        "This Idempotency-Key has already been used with a different request",
        409,
      );
    }

    if (reservation.outcome === "processing") {
      if (!reservation.record.notificationId) {
        throw new AppError(
          "A request with this Idempotency-Key is already being processed",
          409,
        );
      }

      const existingNotification = await getNotificationByIdService(
        reservation.record.notificationId.toString(),
        userId,
      );

      await completeIdempotencyKeyService(reservation.record._id);

      res.status(200).json({
        status: "success",
        message: "Original notification returned",
        data: {
          notification: existingNotification,
        },
      });

      return;
    }

    if (reservation.outcome === "completed") {
      if (!reservation.record.notificationId) {
        throw new AppError(
          "The original notification could not be retrieved",
          500,
        );
      }

      const existingNotification = await getNotificationByIdService(
        reservation.record.notificationId.toString(),
        userId,
      );

      res.status(200).json({
        status: "success",
        message: "Original notification returned",
        data: {
          notification: existingNotification,
        },
      });

      return;
    }

    const notification = await createNotificationService({
      userId,
      recipient,
      channel,
      subject,
      message,
      scheduledAt: scheduledAtDate,
    });

    await saveIdempotencyNotificationService(
      reservation.record._id,
      notification._id,
    );

    await completeIdempotencyKeyService(reservation.record._id);

    res.status(201).json({
      status: "success",
      message: "Notification created successfully",
      data: {
        notification,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getUserNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new AppError(
        "Page must be a positive integer and limit must be between 1 and 100",
        400,
      );
    }

    let status:
      | "pending"
      | "processing"
      | "sent"
      | "delivered"
      | "failed"
      | undefined;

    if (req.query.status !== undefined) {
      if (
        req.query.status !== "pending" &&
        req.query.status !== "processing" &&
        req.query.status !== "sent" &&
        req.query.status !== "delivered" &&
        req.query.status !== "failed"
      ) {
        throw new AppError("Invalid notification status", 400);
      }

      status = req.query.status;
    }

    let channel: "email" | "sms" | "push" | "in-app" | undefined;

    if (req.query.channel !== undefined) {
      if (
        req.query.channel !== "email" &&
        req.query.channel !== "sms" &&
        req.query.channel !== "push" &&
        req.query.channel !== "in-app"
      ) {
        throw new AppError("Invalid notification channel", 400);
      }

      channel = req.query.channel;
    }

    const { notifications, total } = await getUserNotificationsService(
      new Types.ObjectId(req.userId),
      page,
      limit,
      status,
      channel,
    );

    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      status: "success",
      results: notifications.length,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
      data: {
        notifications,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getNotificationById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const notificationId = req.params.id;

    if (typeof notificationId !== "string") {
      throw new AppError("Invalid notification ID", 400);
    }

    const notification = await getNotificationByIdService(
      notificationId,
      new Types.ObjectId(req.userId),
    );

    res.status(200).json({
      status: "success",
      data: {
        notification,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getInAppNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new AppError(
        "Page must be a positive integer and limit must be between 1 and 100",
        400,
      );
    }

    let isRead: boolean | undefined;

    if (req.query.isRead !== undefined) {
      if (req.query.isRead !== "true" && req.query.isRead !== "false") {
        throw new AppError("isRead must be true or false", 400);
      }

      isRead = req.query.isRead === "true";
    }

    const { notifications, total } = await getInAppNotificationsService(
      new Types.ObjectId(req.userId),
      page,
      limit,
      isRead,
    );

    res.status(200).json({
      status: "success",
      results: notifications.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      data: {
        notifications,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getUnreadInAppNotificationCount = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const count = await getUnreadInAppNotificationCountService(
      new Types.ObjectId(req.userId),
    );

    res.status(200).json({
      status: "success",
      data: {
        unreadCount: count,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const markInAppNotificationAsRead = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const notificationId = req.params.id;

    if (typeof notificationId !== "string") {
      throw new AppError("Invalid notification ID", 400);
    }

    const notification = await markInAppNotificationAsReadService(
      notificationId,
      new Types.ObjectId(req.userId),
    );

    res.status(200).json({
      status: "success",
      message: "In-app notification marked as read",
      data: {
        notification,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getNotificationAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    let startDate: Date | undefined;
    let endDate: Date | undefined;

    if (req.query.startDate !== undefined) {
      if (
        typeof req.query.startDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(req.query.startDate)
      ) {
        throw new AppError("startDate must use YYYY-MM-DD format", 400);
      }

      startDate = new Date(`${req.query.startDate}T00:00:00.000Z`);

      if (
        Number.isNaN(startDate.getTime()) ||
        startDate.toISOString().slice(0, 10) !== req.query.startDate
      ) {
        throw new AppError("Invalid startDate", 400);
      }
    }

    if (req.query.endDate !== undefined) {
      if (
        typeof req.query.endDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(req.query.endDate)
      ) {
        throw new AppError("endDate must use YYYY-MM-DD format", 400);
      }

      endDate = new Date(`${req.query.endDate}T23:59:59.999Z`);

      if (
        Number.isNaN(endDate.getTime()) ||
        endDate.toISOString().slice(0, 10) !== req.query.endDate
      ) {
        throw new AppError("Invalid endDate", 400);
      }
    }

    if (startDate && endDate && startDate > endDate) {
      throw new AppError("startDate cannot be after endDate", 400);
    }

    const analytics = await getNotificationAnalyticsService(
      new Types.ObjectId(req.userId),
      startDate,
      endDate,
    );

    res.status(200).json({
      status: "success",
      data: {
        analytics,
      },
    });
  } catch (error) {
    next(error);
  }
};
