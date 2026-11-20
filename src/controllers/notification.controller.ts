import type { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import {
  createNotificationService,
  getUserNotificationsService,
  getNotificationByIdService,
} from "../services/notification.service.js";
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

    const { recipient, channel, subject, message } = req.body;

    const notification = await createNotificationService({
      userId: new Types.ObjectId(req.userId),
      recipient,
      channel,
      subject,
      message,
    });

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
