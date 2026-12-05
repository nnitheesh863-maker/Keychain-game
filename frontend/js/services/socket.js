// ============================================================
// G0015 - KEY CHAIN | Socket.IO Real-Time Client Service
// ============================================================

import { CONFIG } from "../config.js";
import { getAuthToken } from "./api.js";

class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.listeners = new Map();
  }

  connect(playerInfo = null) {
    if (typeof window === "undefined" || typeof window.io !== "function") {
      return null;
    }
    if (this.socket) {
      if (playerInfo) {
        this.emit("player:join", playerInfo);
      }
      return this.socket;
    }

    const token = getAuthToken();
    this.socket = window.io(CONFIG.SOCKET_URL, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 4,
      reconnectionDelay: 1500,
      timeout: 4500,
      auth: token ? { token } : undefined,
    });

    this.socket.on("connect", () => {
      this.connected = true;
      this._dispatch("connection", { connected: true });
      if (playerInfo) {
        this.emit("player:join", playerInfo);
      }
    });

    this.socket.on("disconnect", () => {
      this.connected = false;
      this._dispatch("connection", { connected: false });
    });

    this.socket.on("connect_error", () => {
      this.connected = false;
      this._dispatch("connection", { connected: false });
    });

    for (const evt of [
      "player:online",
      "leaderboard:update",
      "score:updated",
      "level:completed",
    ]) {
      this.socket.on(evt, (payload) => this._dispatch(evt, payload));
    }

    return this.socket;
  }

  emit(event, payload) {
    if (this.socket && this.connected) {
      this.socket.emit(event, payload);
      return true;
    }
    return false;
  }

  subscribeLeaderboard() {
    this.emit("leaderboard:subscribe", {});
  }

  submitLevelComplete(payload) {
    this.emit("level:complete", payload);
    this.emit("score:submit", payload);
  }

  on(event, fn) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(fn);
    return () => this.listeners.get(event)?.delete(fn);
  }

  _dispatch(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }
}

export const socketService = new SocketService();
