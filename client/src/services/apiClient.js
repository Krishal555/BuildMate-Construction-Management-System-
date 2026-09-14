/**
 * apiClient.js — Unified HTTP client for BuildMate
 *
 * Consolidates fetch + axios patterns into a single interface.
 * Handles token injection, response parsing, error normalization,
 * and global 401 → auto‑logout.
 *
 * Usage:
 *   import api from "../services/apiClient.js";
 *
 *   // GET
 *   const { data } = await api.get("projects");
 *
 *   // POST (JSON)
 *   const { data } = await api.post("projects", { title, budget });
 *
 *   // POST (FormData — no Content-Type header set)
 *   const fd = new FormData();
 *   fd.append("file", file);
 *   await api.post("documents", fd, true);   // third param = isFormData
 *
 *   // PUT
 *   await api.put("projects/123", { title });
 *
 *   // DELETE
 *   await api.delete("projects/123");
 *
 * All responses are normalized to { success, message, data, error }.
 * On 401, the token is cleared and the page is redirected to /login.
 */

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/+$/, "")}/api`
  : "/api";

// ── Token helpers ──────────────────────────────────────────────────────────────

function getToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}

function clearAuth() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  sessionStorage.removeItem("token");
}

// ── Normalize response ─────────────────────────────────────────────────────────

function normalizeResponse(data, ok) {
  if (data && typeof data === "object" && "success" in data) {
    return data;
  }
  // Wrap irregular responses
  return ok
    ? { success: true, data }
    : { success: false, message: data?.message || "Request failed", data };
}

// ── Handle 401 globally ────────────────────────────────────────────────────────

function handleUnauthorized() {
  clearAuth();
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

// ── Core request function ──────────────────────────────────────────────────────

async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {};

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const { method = "GET", body, isFormData, params } = options;

  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }

  let url = `${API_BASE}/${endpoint.replace(/^\//, "")}`;
  if (params) {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
    ).toString();
    if (qs) url += `?${qs}`;
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: isFormData ? body : body ? JSON.stringify(body) : undefined,
    });

    const contentType = response.headers.get("content-type") || "";
    const isJSON = contentType.includes("application/json");
    const raw = isJSON ? await response.json() : null;

    if (response.status === 401) {
      handleUnauthorized();
      return { success: false, message: "Session expired. Please log in again." };
    }
    if (response.status === 403) {
      // Forbidden – possible missing permissions or invalid token
      return { success: false, message: "Access denied. You do not have permission to perform this action." };
    }

    return normalizeResponse(raw, response.ok);
  } catch (err) {
    console.error(`[apiClient] ${method} ${endpoint} failed:`, err);
    return { success: false, message: "Network error or server unavailable." };
  }
}

// ── Public API ─────────────────────────────────────────────────────────────────

const api = {
  get: (endpoint, params) => request(endpoint, { method: "GET", params }),

  post: (endpoint, body, isFormData = false) =>
    request(endpoint, { method: "POST", body, isFormData }),

  put: (endpoint, body, isFormData = false) =>
    request(endpoint, { method: "PUT", body, isFormData }),

  patch: (endpoint, body, isFormData = false) =>
    request(endpoint, { method: "PATCH", body, isFormData }),

  delete: (endpoint) => request(endpoint, { method: "DELETE" }),

  /** Raw fetch access for advanced usage — returns Response object */
  raw: async (endpoint, options = {}) => {
    const token = getToken();
    const headers = { ...options.headers };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const url = `${API_BASE}/${endpoint.replace(/^\//, "")}`;
    return fetch(url, { ...options, headers });
  },
};

export default api;
