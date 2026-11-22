import { Worker } from "bullmq";

import redisConnection from "../config/queue.js";

const notificationWorker = new Worker(
  "notification-queue",
  async (job) => {
    console.log("Processing notification job:", job.id);
    console.log("Job name:", job.name);
    console.log("Job data:", job.data);

    return {
      success: true,
      notificationId: job.data.notificationId,
    };
  },
  {
    connection: redisConnection,
  },
);

notificationWorker.on("completed", (job) => {
  console.log(`Job ${job.id} completed successfully`);
});

notificationWorker.on("failed", (job, error) => {
  console.error(`Job ${job?.id} failed:`, error.message);
});

export default notificationWorker;
