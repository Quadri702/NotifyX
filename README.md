# NotifyX — Distributed Notification System

NotifyX is a distributed notification system built with TypeScript and Node.js. It supports multi-channel notification delivery, asynchronous processing, scheduled notifications, and real-time communication.

## Live Deployment

- **Frontend:** [NotifyX Client](https://notifyx-1.onrender.com)
- **Backend:** [NotifyX API](https://notifyx-1pud.onrender.com)
- **API Documentation:** [Swagger UI](https://notifyx-1pud.onrender.com/api-docs/)

## Features

- Multi-channel delivery: Email, SMS, Push, and In-App.
- JWT authentication and role-based authorization.
- Asynchronous processing with BullMQ and Redis.
- Scheduled notification delivery.
- Idempotency to prevent duplicate requests.
- Transactional Outbox Pattern for reliable event publishing.
- Automatic retries and Dead Letter Queue (DLQ).
- Real-time notifications using Socket.IO and Redis Pub/Sub.
- Notification status tracking and read receipts.
- User notification preferences.

## Tech Stack

| Category | Technologies |
|---|---|
| Backend | Node.js, TypeScript, Express.js |
| Database | MongoDB, Mongoose |
| Queue | BullMQ, Redis |
| Authentication | JWT |
| Real-Time | Socket.IO, Redis Pub/Sub |
| Email | Resend |
| SMS | Twilio |
| Push | Firebase Cloud Messaging |
| Testing | Jest, Supertest |
| Infrastructure | Docker, Docker Compose |
| Deployment | Render |

## Architecture

NotifyX uses an event-driven architecture to process notification requests asynchronously.

1. The API validates and authenticates incoming requests.
2. Notifications and outbox events are persisted.
3. The Outbox Worker publishes pending events.
4. BullMQ handles background notification jobs.
5. Notification Workers deliver messages through the appropriate providers.
6. Failed jobs are retried and eventually moved to the Dead Letter Queue.
7. Redis Pub/Sub and Socket.IO distribute real-time notifications to connected users.

## Getting Started

```bash
git clone https://github.com/Quadri702/NotifyX.git
cd NotifyX
npm install
```

Create a `.env` file using `.env.example` and configure the required environment variables.

Start the development server:

```bash
npm run dev
```

Build the application:

```bash
npm run build
```

Run tests:

```bash
npm test
```

## Author

**Quadri702**

Backend Developer | Node.js | TypeScript

[GitHub](https://github.com/Quadri702)
