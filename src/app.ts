import express from "express";
import notificationRoutes from "./routes/notification.routes.js";
import errorHandler from "./middleware/error.middleware.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import requestLogger from "./middleware/request-logger.middleware.js";
import openApiDocument from "./docs/openapi.js";

const app = express();

app.use(express.json());
app.use(requestLogger);

app.get("/api-docs/openapi.json", (_req, res) => {
  res.status(200).json(openApiDocument);
});

app.get("/api-docs", (_req, res) => {
  res.status(200).type("html").send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>NotifyX API Documentation</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          url: "/api-docs/openapi.json",
          dom_id: "#swagger-ui",
          deepLinking: true,
          presets: [SwaggerUIBundle.presets.apis],
          layout: "BaseLayout"
        });
      };
    </script>
  </body>
</html>`);
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);

app.get("/", (_req, res) => {
  res.status(200).json({
    message: "Welcome to NotifyX API",
  });
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "NotifyX API is healthy",
  });
});

app.use("/api/v1/notifications", notificationRoutes);

app.use(errorHandler);

export default app;
