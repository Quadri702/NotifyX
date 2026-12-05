import type { ErrorRequestHandler } from "express";
import AppError from "../utils/app-error.js";
import logger from "../utils/logger.js";

const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    logger.warn("Application error", {
      message: err.message,
      statusCode: err.statusCode,
      method: req.method,
      url: req.originalUrl,
    });

    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });

    return;
  }

  logger.error("Unexpected error", {
    message: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
  });

  res.status(500).json({
    status: "error",
    message: "Internal server error",
  });
};

export default errorHandler;
