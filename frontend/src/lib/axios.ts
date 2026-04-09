import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import Cookies from "js-cookie";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api",
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// ── Request: attach access token if present ───────────────────────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = Cookies.get("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response: auto-refresh on 401, but only for authenticated routes ──────────
let isRefreshing = false;
let failedQueue: Array<{ resolve: (v: string) => void; reject: (e: unknown) => void }> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  failedQueue = [];
}

// Public endpoints that should never trigger a redirect on 401
const PUBLIC_PATHS = ["/doctors/", "/auth/login/", "/auth/register/", "/auth/token/refresh/"];

function isPublicPath(url?: string): boolean {
  if (!url) return false;
  return PUBLIC_PATHS.some((p) => url.includes(p));
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Don't attempt refresh for public endpoints or non-401 errors
    if (
      error.response?.status !== 401 ||
      original._retry ||
      isPublicPath(original.url)
    ) {
      return Promise.reject(error);
    }

    // No refresh token — silently reject without redirecting
    const refresh = Cookies.get("refresh_token");
    if (!refresh) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/token/refresh/`,
        { refresh }
      );
      const newAccess: string = data.access;
      Cookies.set("access_token", newAccess, { expires: 1 });
      processQueue(null, newAccess);
      original.headers.Authorization = `Bearer ${newAccess}`;
      return api(original);
    } catch (refreshError) {
      processQueue(refreshError, null);
      Cookies.remove("access_token");
      Cookies.remove("refresh_token");
      // Only redirect if we're in the browser and on a protected page
      if (typeof window !== "undefined" && !isPublicPath(window.location.pathname)) {
        window.location.href = "/login";
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
