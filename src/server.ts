import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/database.js";
import { connectRedis } from "./config/redis.js";
import "./workers/notification.worker.js";
import "./workers/outbox.worker.js";
import "./config/firebase.js";

const PORT = Number(process.env.PORT) || 3000;

const startServer = async (): Promise<void> => {
  await connectDB();
  await connectRedis();

  app.listen(PORT, () => {
    console.log(`NotifyX API is running on port ${PORT}`);
  });
};

startServer();
