import IORedis from "ioredis";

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
    console.error("worker: Redis error:", err.message);
  });
  return client;
}
