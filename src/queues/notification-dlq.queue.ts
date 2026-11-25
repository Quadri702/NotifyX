import { Queue } from "bullmq";

import redisConnection from "../config/queue.js";

const notificationDLQ = new Queue("notification-dlq", {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: false,
    removeOnFail: false,
  },
});

export default notificationDLQ;
