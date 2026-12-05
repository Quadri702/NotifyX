import express from "express";
import notificationRoutes from "./routes/notification.routes.js";
import errorHandler from "./middleware/error.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import requestLogger from "./middleware/request-logger.middleware.js";

const app = express();

app.use(express.json());
app.use(requestLogger);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);

app.get("/", (_req, res) => {
  res.status(200).json({
    message: "Welcome to NotifyX API",
  });
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "NotifyX API is healthy",
  });
});

app.use("/api/v1/notifications", notificationRoutes);

app.use(errorHandler);

export default app;
