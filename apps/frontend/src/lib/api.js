import axios from "axios";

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
        const res = await axios.post(
          `${API_BASE_URL}/api/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const token = res.data?.accessToken || null;
        setStoredToken(token);
        return token;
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

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function isAuthEndpoint(url = "") {
  return (
    url.startsWith("/api/auth/login") ||
    url.startsWith("/api/auth/register") ||
    url.startsWith("/api/auth/refresh")
  );
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint(originalRequest.url)
    ) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      }
    }

    const message =
      error.response?.data?.message ||
      error.message ||
      (status ? `Request failed (${status})` : "Network error");

    const normalized = new Error(message);
    normalized.status = status;
    normalized.data = error.response?.data;
    return Promise.reject(normalized);
  }
);

/**
 * Unified Axios request helper targeting the API Gateway.
 */
export async function apiRequest(path, options = {}) {
  const { method = "GET", body, headers = {} } = options;
  const response = await apiClient.request({
    url: path,
    method,
    data: body,
    headers,
  });
  return response.data;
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
  remove: (id) =>
    apiRequest(`/api/customers/${id}`, { method: "DELETE" }),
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
  remove: (id) => apiRequest(`/api/invoices/${id}`, { method: "DELETE" }),
};

export const notificationsApi = {
  list: (limit = 20) => apiRequest(`/api/notifications?limit=${limit}`),
  markRead: (id) => apiRequest(`/api/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => apiRequest("/api/notifications/read-all", { method: "PATCH" }),
};
