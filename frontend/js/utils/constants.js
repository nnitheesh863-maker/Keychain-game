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
    environment: "Ancient Beginner Vault",
    timeLimit: 90,
    description: "Learn the dependency chain and unlock the vault exit.",
  },
  {
    id: 2,
    code: "02",
    name: "The Moving Vault",
    difficulty: "Easy",
    environment: "Neon Mechanical Vault",
    timeLimit: 100,
    description: "Navigate sweeping laser gates and rotating beams.",
  },
  {
    id: 3,
    code: "03",
    name: "The Hidden Connection",
    difficulty: "Medium",
    environment: "Underground Energy Lab",
    timeLimit: 115,
    description: "Reveal hidden compartments and solve branching paths.",
  },
  {
    id: 4,
    code: "04",
    name: "The Collapsing Chain",
    difficulty: "Medium",
    environment: "High-Security Unstable Vault",
    timeLimit: 125,
    description: "Cross unstable floor tiles and outsmart security drones.",
  },
  {
    id: 5,
    code: "05",
    name: "The Master Key Protocol",
    difficulty: "Hard",
    environment: "Grand Master Vault",
    timeLimit: 150,
    description: "Execute the multi-lock protocol through full vault defense.",
  },
];
