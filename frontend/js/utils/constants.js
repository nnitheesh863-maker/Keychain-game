// ============================================================
// G0015 - KEY CHAIN | Shared Constants & Semantic Palette
// ============================================================

export const GAME_STATES = Object.freeze({
  MENU: "MENU",
  LOADING: "LOADING",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETED: "LEVEL_COMPLETED",
  GAME_OVER: "GAME_OVER",
  GAME_COMPLETED: "GAME_COMPLETED",
});

export const PALETTE = Object.freeze({
  VOID: "#060A18",
  INDIGO: "#111836",
  VIOLET: "#1D154A",
  CYAN: "#00E5FF",
  EMERALD: "#00E676",
  AMBER: "#FFB300",
  GOLD: "#FFD54F",
  CORAL: "#FF4D6D",
  MAGENTA: "#E040FB",
  WHITE: "#F4F7FF",
  SLATE: "#7C8CB8",
});

export const NODE_STATES = Object.freeze({
  HIDDEN: "hidden",
  LOCKED: "locked",
  AVAILABLE: "available",
  COMPLETED: "completed",
});

export const LEVEL_SUMMARIES = [
  {
    id: 1,
    code: "01",
    name: "The First Key",
    difficulty: "Easy",
