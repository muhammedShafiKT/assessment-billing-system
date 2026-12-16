import IORedis from "ioredis";

/**
 * Shared Redis connection options for BullMQ queues.
 */
export function getRedisConnectionOptions() {
  return {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT || 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null,
  };
}

export function createRedisClient() {
  const client = new IORedis(getRedisConnectionOptions());
  client.on("error", (err) => {
    console.error("billing-service: Redis error:", err.message);
  });
  return client;
}
