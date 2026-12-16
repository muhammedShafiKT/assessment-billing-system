import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import databaseconnecting from "./config/db.js";
import authRoutes from "./routes/auth.routes.js";
import { seedDemoUser } from "./utils/seedDemoUser.js";

const app = express();
const PORT = process.env.PORT || 4001;

app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", service: "auth-service" });
});

app.use("/api/auth", authRoutes);

await databaseconnecting();
await seedDemoUser();

app.listen(PORT, () => {
  console.log(`auth-service listening on port ${PORT}`);
});
