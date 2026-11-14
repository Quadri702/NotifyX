import type { Request, Response } from "express";

export const createNotification = (req: Request, res: Response): void => {
  const { recipient, channel, subject, message } = req.body;

  res.status(200).json({
    message: "Notification request received",
    data: {
      recipient,
      channel,
      subject,
      message,
    },
  });
};
