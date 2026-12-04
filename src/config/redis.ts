import { createClient } from "redis";

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";

const redisClient = createClient({
  url: redisUrl,
});

const redisPublisher = createClient({
  url: redisUrl,
});

const redisSubscriber = createClient({
  url: redisUrl,
});

redisClient.on("error", (error) => {
  console.error("Redis connection error:", error);
});

redisPublisher.on("error", (error) => {
  console.error("Redis publisher error:", error);
});

redisSubscriber.on("error", (error) => {
  console.error("Redis subscriber error:", error);
});

const connectRedis = async (): Promise<void> => {
  await Promise.all([
    redisClient.connect(),
    redisPublisher.connect(),
    redisSubscriber.connect(),
  ]);

  console.log("Redis connected successfully");
};

export { redisClient, redisPublisher, redisSubscriber, connectRedis };
