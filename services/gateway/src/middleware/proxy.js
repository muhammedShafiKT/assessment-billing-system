import { createProxyMiddleware } from "http-proxy-middleware";

/**
 * Create a reverse proxy middleware for one or more API path prefixes.
 */
export function createServiceProxy(pathFilter, target, serviceName) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter,
    on: {
      error: (err, _req, res) => {
        console.error(`[Gateway] Proxy error for ${serviceName}:`, err.message);
        if (!res.headersSent) {
          res.status(502).json({
            message: `${serviceName} is currently unavailable`,
          });
        }
      },
    },
  });
}
