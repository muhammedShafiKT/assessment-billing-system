const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const TOKEN_STORAGE_KEY = "mini_billing_access_token";

export function getStoredToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

let refreshPromise = null;

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (!res.ok) {
          setStoredToken(null);
          return null;
        }
        const data = await res.json().catch(() => ({}));
        if (data.accessToken) {
          setStoredToken(data.accessToken);
        }
        return data.accessToken || null;
      } catch {
        setStoredToken(null);
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

/**
 * Unified API request helper targeting the API Gateway.
 * Automatically attaches Bearer token, retries once on 401 via refresh token, and throws readable errors.
 */
export async function apiRequest(path, options = {}, allowRetry = true) {
  const { method = "GET", body, headers = {} } = options;
  const token = getStoredToken();

  const requestHeaders = {
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: "include",
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const isAuthEndpoint =
    path.startsWith("/api/auth/login") ||
    path.startsWith("/api/auth/register") ||
    path.startsWith("/api/auth/refresh");

  if (res.status === 401 && allowRetry && !isAuthEndpoint) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiRequest(path, options, false);
    }
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(data.message || `Request failed (${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  login: (payload) => apiRequest("/api/auth/login", { method: "POST", body: payload }),
  register: (payload) => apiRequest("/api/auth/register", { method: "POST", body: payload }),
  getMe: () => apiRequest("/api/auth/getme"),
  logout: () => apiRequest("/api/auth/logout", { method: "POST" }),
};

export const dashboardApi = {
  getSummary: () => apiRequest("/api/dashboard"),
};

export const customersApi = {
  list: (search = "") => {
    const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
    return apiRequest(`/api/customers${qs}`);
  },
  getById: (id) => apiRequest(`/api/customers/${id}`),
  create: (payload) => apiRequest("/api/customers", { method: "POST", body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/customers/${id}`, { method: "PUT", body: payload }),
};

export const invoicesApi = {
  list: (status = "") => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiRequest(`/api/invoices${qs}`);
  },
  getById: (id) => apiRequest(`/api/invoices/${id}`),
  create: (payload) => apiRequest("/api/invoices", { method: "POST", body: payload }),
  update: (id, payload) =>
    apiRequest(`/api/invoices/${id}`, { method: "PUT", body: payload }),
  markPaid: (id) => apiRequest(`/api/invoices/${id}/pay`, { method: "PATCH" }),
};

export const notificationsApi = {
  list: (limit = 20) => apiRequest(`/api/notifications?limit=${limit}`),
  markRead: (id) => apiRequest(`/api/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => apiRequest("/api/notifications/read-all", { method: "PATCH" }),
};
