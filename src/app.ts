import express from "express";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Welcome to NotifyX API",
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "NotifyX API is running",
  });
});

export default app;
