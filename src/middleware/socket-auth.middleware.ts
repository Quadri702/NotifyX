import type { Socket } from "socket.io";

import AppError from "../utils/app-error.js";
import { verifyAuthToken } from "./auth.middleware.js";

export const socketAuthMiddleware = (
  socket: Socket,
  next: (error?: Error) => void,
): void => {
  const token = socket.handshake.auth.token;

  if (typeof token !== "string" || !token.trim()) {
    next(new AppError("You are not authenticated", 401));
    return;
  }

  try {
    const decoded = verifyAuthToken(token);

    socket.data.userId = decoded.userId;
    socket.data.userRole = decoded.role;

    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
};
