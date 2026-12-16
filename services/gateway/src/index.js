import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import { createServiceProxy } from "./middleware/proxy.js";
import { initSocketServer } from "./socket/socketServer.js";

const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || "http://localhost:4001";
const BILLING_SERVICE_URL = process.env.BILLING_SERVICE_URL || "http://localhost:4002";

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "gateway" });
});

app.use(createServiceProxy("/api/auth", AUTH_SERVICE_URL, "auth-service"));

app.use(
  createServiceProxy(
    ["/api/dashboard", "/api/customers", "/api/invoices", "/api/notifications"],
    BILLING_SERVICE_URL,
    "billing-service"
  )
);

const httpServer = http.createServer(app);
const { closeRedis } = initSocketServer(httpServer, CLIENT_URL);

httpServer.listen(PORT, () => {
  console.log(`gateway listening on port ${PORT}`);
});

async function shutdown(signal) {
  console.log(`[Gateway] Received ${signal}, shutting down...`);
  await closeRedis();
  httpServer.close(() => process.exit(0));
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
