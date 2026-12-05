// ============================================================
// G0015 - KEY CHAIN | Level 2: The Moving Vault (Easy)
// Chain: KEY_A -> LOCK_A -> KEY_B -> POWER_NODE -> KEY_C -> EXIT
// ============================================================

export const Level2 = {
  id: 2,
  name: "The Moving Vault",
  difficulty: "Easy",
  environment: "Neon Mechanical Vault",
  timeLimit: 100,
  theme: {
    topColor: "#091230",
    midColor: "#141B44",
    bottomColor: "#060A18",
    accent: "#00E5FF",
  },
  spawn: { x: 90, y: 710 },
  walls: [
    { x: 18, y: 18, w: 414, h: 72 },
    // Lower divider wall with Door 1
    { x: 18, y: 525, w: 167, h: 18 },
    { x: 265, y: 525, w: 167, h: 18 },
    // Mid-upper chasm with Energy Bridge
    { x: 18, y: 300, w: 167, h: 36 },
    { x: 265, y: 300, w: 167, h: 36 },
    // Pillar cover in lower bay
    { x: 205, y: 615, w: 40, h: 42 },
  ],
  doors: [
    {
      id: "DOOR_1",
      label: "Laser Bulkhead",
      x: 185,
      y: 525,
      w: 80,
      h: 18,
      unlockedBy: "LOCK_A",
    },
  ],
  bridges: [
    {
      id: "BRIDGE_1",
      label: "Plasma Bridge",
      x: 185,
      y: 300,
      w: 80,
      h: 36,
      activatedBy: "POWER_NODE",
    },
  ],
  keys: [
    { id: "KEY_A", label: "Key A", x: 360, y: 685, color: "#FFB300" },
    { id: "KEY_B", label: "Key B", x: 360, y: 420, color: "#FFD54F" },
    { id: "KEY_C", label: "Key C", x: 355, y: 205, color: "#FFB300" },
