const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "NotifyX API",
    version: "1.0.0",
    description:
      "API documentation for NotifyX, a distributed notification platform supporting email, SMS, push, and in-app notifications. Authenticated endpoints require a JWT Bearer token.",
  },
  servers: [{ url: "/", description: "Current NotifyX host (local or deployed)" }],
  tags: [
    { name: "Health", description: "Service health" },
    { name: "Authentication", description: "User registration and login" },
    { name: "Users", description: "User notification preferences" },
    { name: "Notifications", description: "Create and retrieve notifications" },
    { name: "In-app notifications", description: "In-app inbox and read state" },
    { name: "Analytics", description: "Notification delivery statistics" },
  ],
  paths: {
    "/": {
      get: {
        tags: ["Health"],
        summary: "API welcome message",
        responses: {
          "200": {
            description: "API welcome message",
            content: { "application/json": { schema: { type: "object", properties: { message: { type: "string", example: "Welcome to NotifyX API" } } } } },
          },
        },
      },
    },
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Check API health",
        responses: {
          "200": {
            description: "API is healthy",
            content: { "application/json": { schema: { $ref: "#/components/schemas/HealthResponse" } } },
          },
        },
      },
    },
    "/api/v1/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a user",
        description: "Creates a user account. Passwords must contain at least 8 characters.",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/RegisterRequest" } } },
        },
        responses: {
          "201": { description: "User registered", content: { "application/json": { schema: { $ref: "#/components/schemas/AuthUserResponse" } } } },
          "400": { description: "Request validation failed", content: { "application/json": { schema: { $ref: "#/components/schemas/ValidationError" } } } },
          "409": { description: "Email is already registered", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "500": { description: "Unexpected server error", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
    "/api/v1/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Log in",
        description: "Authenticates a user and returns a JWT that is valid for one day.",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } } },
        },
        responses: {
          "200": { description: "Login successful", content: { "application/json": { schema: { $ref: "#/components/schemas/LoginResponse" } } } },
          "400": { description: "Request validation failed", content: { "application/json": { schema: { $ref: "#/components/schemas/ValidationError" } } } },
          "401": { description: "Invalid email or password", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "403": { description: "Account is deactivated", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "500": { description: "Unexpected server error", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
    "/api/v1/users/preferences": {
      get: {
        tags: ["Users"],
        summary: "Get notification preferences",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Preferences retrieved", content: { "application/json": { schema: { $ref: "#/components/schemas/PreferencesResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "404": { description: "User not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
      patch: {
        tags: ["Users"],
        summary: "Update notification preferences",
        description: "Provide at least one preference. All supplied values must be booleans; unknown fields are rejected.",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdatePreferencesRequest" }, examples: { disableSms: { summary: "Disable SMS notifications", value: { sms: false } }, updateSeveral: { summary: "Update multiple preferences", value: { email: true, push: false, inApp: true } } } } },
        },
        responses: {
          "200": { description: "Preferences updated", content: { "application/json": { schema: { $ref: "#/components/schemas/PreferencesResponse" } } } },
          "400": { description: "No preferences supplied, invalid field, or non-boolean value", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "404": { description: "User not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
    "/api/v1/notifications": {
      post: {
        tags: ["Notifications"],
        summary: "Create a notification",
        description: "Creates a notification and its outbox event. Idempotency-Key is required. Repeating the same key and payload returns the original notification; reusing the key with a different payload returns 409. scheduledAt, when supplied, must be in the future and include an explicit timezone.",
        security: [{ bearerAuth: [] }],
        parameters: [{ name: "Idempotency-Key", in: "header", required: true, description: "Unique request key, maximum 255 characters.", schema: { type: "string", maxLength: 255 }, example: "notifyx-request-001" }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateNotificationRequest" }, examples: { email: { summary: "Email notification", value: { recipient: "customer@example.com", channel: "email", subject: "Order update", message: "Your order has shipped." } }, inApp: { summary: "In-app notification", value: { recipient: "user@example.com", channel: "in-app", message: "You have a new update." } }, scheduled: { summary: "Scheduled notification", value: { recipient: "+2348012345678", channel: "sms", message: "Your appointment is tomorrow.", scheduledAt: "2027-01-01T09:00:00.000Z" } } } } },
        },
        responses: {
          "201": { description: "Notification created", content: { "application/json": { schema: { $ref: "#/components/schemas/NotificationResponse" } } } },
          "200": { description: "Original notification returned for an idempotent replay", content: { "application/json": { schema: { $ref: "#/components/schemas/NotificationResponse" } } } },
          "400": { description: "Missing or invalid idempotency key, invalid body, or invalid scheduledAt", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "403": { description: "The user has disabled the requested notification channel", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "409": { description: "Idempotency key conflict or request already processing", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "500": { description: "Notification creation failed", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
      get: {
        tags: ["Notifications"],
        summary: "List the authenticated user's notifications",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/Page" },
          { $ref: "#/components/parameters/Limit" },
          { name: "status", in: "query", required: false, schema: { $ref: "#/components/schemas/NotificationStatus" } },
          { name: "channel", in: "query", required: false, schema: { $ref: "#/components/schemas/NotificationChannel" } },
        ],
        responses: {
          "200": { description: "Notifications retrieved", content: { "application/json": { schema: { $ref: "#/components/schemas/NotificationListResponse" } } } },
          "400": { description: "Invalid pagination, status, or channel filter", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
    "/api/v1/notifications/in-app": {
      get: {
        tags: ["In-app notifications"],
        summary: "List in-app notifications",
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: "#/components/parameters/Page" },
          { $ref: "#/components/parameters/Limit" },
          { name: "isRead", in: "query", required: false, description: "Filter by read state.", schema: { type: "boolean" } },
        ],
        responses: {
          "200": { description: "In-app notifications retrieved", content: { "application/json": { schema: { $ref: "#/components/schemas/NotificationListResponse" } } } },
          "400": { description: "Invalid pagination or isRead value", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
    "/api/v1/notifications/in-app/unread-count": {
      get: {
        tags: ["In-app notifications"],
        summary: "Get unread in-app notification count",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "Unread count retrieved", content: { "application/json": { schema: { $ref: "#/components/schemas/UnreadCountResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
    "/api/v1/notifications/in-app/{id}/read": {
      patch: {
        tags: ["In-app notifications"],
        summary: "Mark an in-app notification as read",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/NotificationId" }],
        responses: {
          "200": { description: "Notification marked as read", content: { "application/json": { schema: { $ref: "#/components/schemas/NotificationResponse" } } } },
          "400": { description: "Invalid notification ID", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "404": { description: "In-app notification not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
    "/api/v1/notifications/analytics": {
      get: {
        tags: ["Analytics"],
        summary: "Get notification analytics",
        description: "Optional date filters use YYYY-MM-DD. The start date cannot be after the end date.",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "startDate", in: "query", required: false, schema: { type: "string", format: "date", example: "2026-12-01" } },
          { name: "endDate", in: "query", required: false, schema: { type: "string", format: "date", example: "2026-12-31" } },
        ],
        responses: {
          "200": { description: "Analytics retrieved", content: { "application/json": { schema: { $ref: "#/components/schemas/AnalyticsResponse" } } } },
          "400": { description: "Invalid date or date range", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
    "/api/v1/notifications/{id}": {
      get: {
        tags: ["Notifications"],
        summary: "Get a notification by ID",
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: "#/components/parameters/NotificationId" }],
        responses: {
          "200": { description: "Notification retrieved", content: { "application/json": { schema: { $ref: "#/components/schemas/NotificationResponse" } } } },
          "400": { description: "Invalid notification ID", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "401": { description: "Missing or invalid JWT", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
          "404": { description: "Notification not found for this user", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT", description: "Paste the JWT returned by POST /api/v1/auth/login. Do not include the Bearer prefix in the value." },
    },
    parameters: {
      Page: { name: "page", in: "query", required: false, description: "Page number (default 1).", schema: { type: "integer", minimum: 1, default: 1 } },
      Limit: { name: "limit", in: "query", required: false, description: "Results per page (default 10, maximum 100).", schema: { type: "integer", minimum: 1, maximum: 100, default: 10 } },
      NotificationId: { name: "id", in: "path", required: true, description: "MongoDB notification ObjectId.", schema: { type: "string", pattern: "^[a-fA-F0-9]{24}$", example: "674f1a2b3c4d5e6f78901234" } },
    },
    schemas: {
      HealthResponse: { type: "object", properties: { status: { type: "string", example: "success" }, message: { type: "string", example: "NotifyX API is healthy" } }, required: ["status", "message"] },
      RegisterRequest: { type: "object", required: ["name", "email", "password"], properties: { name: { type: "string", minLength: 1, example: "Ada Lovelace" }, email: { type: "string", format: "email", example: "ada@example.com" }, password: { type: "string", minLength: 8, format: "password", example: "strongPassword123" } }, additionalProperties: false },
      LoginRequest: { type: "object", required: ["email", "password"], properties: { email: { type: "string", format: "email", example: "ada@example.com" }, password: { type: "string", format: "password", example: "strongPassword123" } }, additionalProperties: false },
      User: { type: "object", properties: { id: { type: "string", example: "674f1a2b3c4d5e6f78901234" }, name: { type: "string", example: "Ada Lovelace" }, email: { type: "string", format: "email", example: "ada@example.com" }, role: { type: "string", enum: ["user", "admin"], example: "user" } }, required: ["id", "name", "email", "role"] },
      AuthUserResponse: { type: "object", properties: { status: { type: "string", example: "success" }, message: { type: "string", example: "User registered successfully" }, data: { type: "object", properties: { user: { $ref: "#/components/schemas/User" } } } }, required: ["status", "message", "data"] },
      LoginResponse: { type: "object", properties: { status: { type: "string", example: "success" }, message: { type: "string", example: "Login successful" }, data: { type: "object", properties: { token: { type: "string", description: "JWT valid for one day." }, user: { $ref: "#/components/schemas/User" } } } }, required: ["status", "message", "data"] },
      NotificationChannel: { type: "string", enum: ["email", "sms", "push", "in-app"] },
      NotificationStatus: { type: "string", enum: ["pending", "processing", "sent", "delivered", "failed"] },
      CreateNotificationRequest: { type: "object", required: ["recipient", "channel", "message"], properties: { recipient: { type: "string", minLength: 1, example: "customer@example.com", description: "Destination address, phone number, or recipient identifier appropriate for the selected channel." }, channel: { $ref: "#/components/schemas/NotificationChannel" }, subject: { type: "string", minLength: 1, example: "Account update" }, message: { type: "string", minLength: 1, example: "Your account has been updated." }, scheduledAt: { type: "string", format: "date-time", description: "Optional future date-time with an explicit timezone offset or Z suffix.", example: "2027-01-01T09:00:00.000Z" } }, additionalProperties: false },
      Notification: { type: "object", properties: { _id: { type: "string", example: "674f1a2b3c4d5e6f78901234" }, userId: { type: "string", example: "674f1a2b3c4d5e6f78901234" }, recipient: { type: "string" }, channel: { $ref: "#/components/schemas/NotificationChannel" }, subject: { type: "string", nullable: true }, message: { type: "string" }, status: { $ref: "#/components/schemas/NotificationStatus" }, attempts: { type: "integer", minimum: 0 }, providerMessageId: { type: "string", nullable: true }, scheduledAt: { type: "string", format: "date-time", nullable: true }, isRead: { type: "boolean" }, readAt: { type: "string", format: "date-time", nullable: true }, createdAt: { type: "string", format: "date-time" }, updatedAt: { type: "string", format: "date-time" } }, required: ["_id", "userId", "recipient", "channel", "message", "status", "attempts", "isRead", "createdAt", "updatedAt"] },
      NotificationResponse: { type: "object", properties: { status: { type: "string", example: "success" }, message: { type: "string", nullable: true }, data: { type: "object", properties: { notification: { $ref: "#/components/schemas/Notification" } }, required: ["notification"] } }, required: ["status", "data"] },
      NotificationListResponse: { type: "object", properties: { status: { type: "string", example: "success" }, results: { type: "integer" }, pagination: { type: "object", properties: { total: { type: "integer" }, page: { type: "integer" }, limit: { type: "integer" }, totalPages: { type: "integer" } }, required: ["total", "page", "limit", "totalPages"] }, data: { type: "object", properties: { notifications: { type: "array", items: { $ref: "#/components/schemas/Notification" } } } } }, required: ["status", "results", "pagination", "data"] },
      Preferences: { type: "object", properties: { email: { type: "boolean", default: true }, sms: { type: "boolean", default: true }, push: { type: "boolean", default: true }, inApp: { type: "boolean", default: true } }, required: ["email", "sms", "push", "inApp"] },
      UpdatePreferencesRequest: { type: "object", minProperties: 1, properties: { email: { type: "boolean" }, sms: { type: "boolean" }, push: { type: "boolean" }, inApp: { type: "boolean" } }, additionalProperties: false },
      PreferencesResponse: { type: "object", properties: { status: { type: "string", example: "success" }, data: { type: "object", properties: { preferences: { $ref: "#/components/schemas/Preferences" } } } }, required: ["status", "data"] },
      UnreadCountResponse: { type: "object", properties: { status: { type: "string", example: "success" }, data: { type: "object", properties: { unreadCount: { type: "integer", example: 3 } } } }, required: ["status", "data"] },
      AnalyticsResponse: {
        type: "object",
        properties: {
          status: { type: "string", example: "success" },
          data: {
            type: "object",
            properties: {
              analytics: {
                type: "object",
                properties: {
                  total: { type: "integer" },
                  sent: { type: "integer" },
                  delivered: { type: "integer" },
                  successful: { type: "integer" },
                  failed: { type: "integer" },
                  pending: { type: "integer" },
                  processing: { type: "integer" },
                  successRate: { type: "number" },
                  failureRate: { type: "number" },
                },
                required: ["total", "sent", "delivered", "successful", "failed", "pending", "processing", "successRate", "failureRate"],
              },
            },
          },
        },
        required: ["status", "data"],
      },
      ErrorResponse: { type: "object", properties: { status: { type: "string", example: "error" }, message: { type: "string", example: "Invalid or expired token" } }, required: ["status", "message"] },
      ValidationError: { type: "object", properties: { status: { type: "string", example: "error" }, errors: { type: "array", items: { type: "object", properties: { type: { type: "string" }, value: {}, msg: { type: "string" }, path: { type: "string" }, location: { type: "string" } } } } }, required: ["status", "errors"] },
    },
  },
} as const;

export default openApiDocument;
