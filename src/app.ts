import express from "express";
import notificationRoutes from "./routes/notification.routes.js";
import errorHandler from "./middleware/error.middleware.js";

const app = express();

app.use(express.json());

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
