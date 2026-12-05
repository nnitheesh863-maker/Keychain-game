// ============================================================
// G0015 - KEY CHAIN | REST API Client with Offline Resilience
// ============================================================

import { CONFIG } from "../config.js";
import { storage } from "../utils/storage.js";

const TOKEN_KEY = "auth_token";

export function getAuthToken() {
  return storage.get(TOKEN_KEY, null);
}

export function setAuthToken(token) {
  if (token) {
    storage.set(TOKEN_KEY, token);
  } else {
    storage.remove(TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), options.timeout || 5500);

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === "AbortError" || err instanceof TypeError) {
      const offlineErr = new Error("Backend server unreachable (offline mode active).");
      offlineErr.isOffline = true;
      throw offlineErr;
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function checkBackendHealth() {
  try {
    const data = await apiRequest("/health", { timeout: 2500 });
    return { online: true, data };
  } catch {
    return { online: false, data: null };
  }
}
