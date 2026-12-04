import { redisSubscriber } from "./redis.js";
import { getIO } from "./socket.js";

const NOTIFICATION_CHANNEL = "notifyx:notifications";

export const subscribeToNotificationEvents = async (): Promise<void> => {
  await redisSubscriber.subscribe(NOTIFICATION_CHANNEL, (message) => {
    console.log("Redis notification event received");

    try {
      const event = JSON.parse(message);

      const { userId, notification } = event;

      if (!userId || !notification) {
        console.log("Invalid notification event received");
        return;
      }

      console.log("Emitting notification to user:", userId);

      getIO().to(`user:${userId}`).emit("notification:new", notification);
    } catch (error) {
      console.error("Failed to process notification event:", error);
    }
  });

  console.log("Subscribed to notification events");
};
