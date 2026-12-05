// ============================================================
// G0015 - KEY CHAIN | Frontend Runtime Configuration
// ============================================================

const isLocalhost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");

const injected =
  (typeof window !== "undefined" && window.__KEYCHAIN_CONFIG__) || {};

export const CONFIG = {
  GAME_ID: "G0015",
  GAME_NAME: "KEY CHAIN",
  LOGICAL_WIDTH: 450,
  LOGICAL_HEIGHT: 800,
  FIXED_DT_CAP: 0.05,
  API_BASE_URL:
    injected.API_BASE_URL ||
    (isLocalhost
      ? "http://localhost:5000/api"
      : "https://key-chain-api.onrender.com/api"),
  SOCKET_URL:
    injected.SOCKET_URL ||
    (isLocalhost
      ? "http://localhost:5000"
      : "https://key-chain-api.onrender.com"),
};
