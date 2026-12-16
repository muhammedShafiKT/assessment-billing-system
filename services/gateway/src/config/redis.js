import IORedis from "ioredis";

export function createRedisClient() {
  const client = new IORedis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT || 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null,
  });

  client.on("error", (err) => {
    console.error("gateway: Redis error:", err.message);
  });

  return client;
}
