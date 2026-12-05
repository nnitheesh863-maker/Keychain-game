// ============================================================
// G0015 - KEY CHAIN | Authentication Service
// ============================================================

import { apiRequest, getAuthToken, setAuthToken } from "./api.js";
import { storage } from "../utils/storage.js";

const PLAYER_KEY = "player_profile";

export const authService = {
  getCachedPlayer() {
    return storage.get(PLAYER_KEY, {
      id: "guest",
      username: "Guest Explorer",
      isGuest: true,
    });
  },

  isAuthenticated() {
    return Boolean(getAuthToken());
  },

  async register({ username, email, password }) {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: { username, email, password },
    });
    if (res.data?.token) {
      setAuthToken(res.data.token);
      storage.set(PLAYER_KEY, { ...res.data.player, isGuest: false });
    }
    return res.data;
  },

  async login({ email, password }) {
    const res = await apiRequest("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    if (res.data?.token) {
      setAuthToken(res.data.token);
      storage.set(PLAYER_KEY, { ...res.data.player, isGuest: false });
    }
    return res.data;
  },

  async fetchMe() {
    if (!getAuthToken()) return null;
    try {
      const res = await apiRequest("/auth/me");
      if (res.data?.player) {
        storage.set(PLAYER_KEY, { ...res.data.player, isGuest: false });
        return res.data.player;
      }
      return null;
    } catch (err) {
      if (err.status === 401) {
        this.logout();
      }
      return null;
    }
  },

  async updateProfile({ username }) {
    const res = await apiRequest("/player/profile", {
      method: "PUT",
      body: { username },
    });
    if (res.data?.player) {
      storage.set(PLAYER_KEY, { ...res.data.player, isGuest: false });
    }
    return res.data;
  },

  logout() {
    setAuthToken(null);
    storage.remove(PLAYER_KEY);
  },
};
