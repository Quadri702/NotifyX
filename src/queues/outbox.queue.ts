import { Queue } from "bullmq";
import redisConnection from "../config/queue.js";

const outboxQueue = new Queue("outbox-processor", {
  connection: redisConnection,
});

export default outboxQueue;
