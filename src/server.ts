import "dotenv/config";
import { createServer } from "http";
import app from "./app.js";
import connectDB from "./config/database.js";
import { connectRedis } from "./config/redis.js";
import { initializeSocket } from "./config/socket.js";
import { subscribeToNotificationEvents } from "./config/socket-events.js";
import "./config/firebase.js";

const PORT = Number(process.env.PORT) || 3000;

const startServer = async (): Promise<void> => {
  await connectDB();
  await connectRedis();

  await import("./workers/notification.worker.js");
  await import("./workers/outbox.worker.js");

  const httpServer = createServer(app);

  initializeSocket(httpServer);

  await subscribeToNotificationEvents();

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`NotifyX API is running on port ${PORT}`);
  });
};
startServer();
