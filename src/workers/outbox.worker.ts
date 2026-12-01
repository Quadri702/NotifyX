import { Worker } from "bullmq";
import redisConnection from "../config/queue.js";
import OutboxEvent from "../models/outbox-event.model.js";
import notificationQueue from "../queues/notification.queue.js";
import outboxQueue from "../queues/outbox.queue.js";

const processOutboxEvents = async () => {
  const staleThreshold = new Date(Date.now() - 5 * 60 * 1000);

  await OutboxEvent.updateMany(
    {
      status: "processing",
      processingAt: { $lt: staleThreshold },
    },
    {
      $set: {
        status: "pending",
      },
      $unset: {
        processingAt: 1,
      },
    },
  );

  const events = await OutboxEvent.find({
    status: "pending",
  })
    .sort({ createdAt: 1 })
    .limit(10);

  for (const event of events) {
    let claimedEventId = event._id;

    try {
      const claimedEvent = await OutboxEvent.findOneAndUpdate(
        {
          _id: event._id,
          status: "pending",
        },
        {
          $set: {
            status: "processing",
            processingAt: new Date(),
          },
          $unset: {
            lastError: 1,
          },
        },
        {
          returnDocument: "after",
        },
      );

      if (!claimedEvent) {
        continue;
      }

      claimedEventId = claimedEvent._id;

      const scheduledAt = claimedEvent.payload.scheduledAt;

      const delay = scheduledAt
        ? Math.max(0, scheduledAt.getTime() - Date.now())
        : 0;

      await notificationQueue.add(
        "send-notification",
        {
          notificationId: claimedEvent.payload.notificationId.toString(),
          channel: claimedEvent.payload.channel,
        },
        {
          jobId: claimedEvent._id.toString(),
          delay,
          attempts: 5,
          backoff: {
            type: "custom",
            delay: 1000,
          },
          removeOnComplete: false,
        },
      );

      await OutboxEvent.findByIdAndUpdate(claimedEvent._id, {
        $set: {
          status: "published",
          publishedAt: new Date(),
        },
        $unset: {
          processingAt: 1,
          lastError: 1,
        },
      });
    } catch (error) {
      await OutboxEvent.findByIdAndUpdate(claimedEventId, {
        $set: {
          status: "pending",
          lastError: error instanceof Error ? error.message : "Unknown error",
        },
        $unset: {
          processingAt: 1,
        },
      });

      console.error("Outbox event publishing failed:", error);
    }
  }
};

const outboxWorker = new Worker(
  "outbox-processor",
  async () => {
    await processOutboxEvents();
  },
  {
    connection: redisConnection,
    concurrency: 1,
  },
);

outboxWorker.on("completed", () => {
  console.log("Outbox processing cycle completed");
});

outboxWorker.on("failed", (job, error) => {
  console.error(`Outbox processing failed for job ${job?.id}:`, error.message);
});

await outboxQueue.upsertJobScheduler(
  "outbox-processing-scheduler",
  {
    every: 5000,
  },
  {
    name: "process-outbox",
    data: {},
  },
);

export default outboxWorker;
