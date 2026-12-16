import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import jwt from "jsonwebtoken";
import { createRedisClient } from "../config/redis.js";

function parseCookieValue(cookieHeader, key) {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [k, ...rest] = part.trim().split("=");
    if (k === key) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

function extractSocketToken(socket) {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.startsWith("Bearer ") ? authToken.slice(7).trim() : authToken.trim();
  }

  const authHeader = socket.handshake.headers?.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return parseCookieValue(socket.handshake.headers?.cookie, "accesstoken");
}

/**
 * Initialize Socket.IO with Redis adapter and JWT handshake authentication.
 */
export function initSocketServer(httpServer, clientOrigin) {
  const io = new Server(httpServer, {
    cors: {
      origin: clientOrigin,
      credentials: true,
    },
  });

  const pubClient = createRedisClient();
  const subClient = pubClient.duplicate();
  subClient.on("error", (err) => {
    console.error("gateway: Redis subClient error:", err.message);
  });

  io.adapter(createAdapter(pubClient, subClient));

  io.use((socket, next) => {
    const token = extractSocketToken(socket);
    if (!token) {
      return next(new Error("Unauthorized: access token required"));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.user = decoded;
      return next();
    } catch {
      return next(new Error("Unauthorized: invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user?.userId;
    if (!userId) {
      socket.disconnect(true);
      return;
    }

    const userRoom = `user:${userId}`;
    socket.join(userRoom);
    console.log(`[Socket.IO] Connected user=${userId}, socket=${socket.id}`);

    socket.on("disconnect", (reason) => {
      console.log(`[Socket.IO] Disconnected user=${userId} (${reason})`);
    });
  });

  return {
    io,
    closeRedis: async () => {
      await Promise.allSettled([pubClient.quit(), subClient.quit()]);
    },
  };
}
