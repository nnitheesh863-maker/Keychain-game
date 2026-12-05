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
  ],
  locks: [
    { id: "LOCK_A", label: "Lock A", kind: "lock", x: 95, y: 585 },
    { id: "POWER_NODE", label: "Bridge Node", kind: "power_node", x: 95, y: 395 },
  ],
  exit: { id: "EXIT", label: "Exit", x: 105, y: 150, radius: 24 },
  hazards: [
    // Sweeping laser in lower right corridor
    {
      type: "moving_laser",
      x1: 260,
      y1: 590,
      x2: 412,
      y2: 590,
      dx: 0,
      dy: 65,
      speed: 1.55,
      phase: 0,
    },
    // Rotating energy beam in center chamber
    {
      type: "rotating_beam",
      cx: 225,
      cy: 430,
      length: 76,
      angularSpeed: 1.15,
      startAngle: 0,
    },
    // Upper corridor sweeper
    {
      type: "moving_laser",
      x1: 165,
      y1: 130,
      x2: 165,
      y2: 260,
      dx: 115,
      dy: 0,
      speed: 1.35,
      phase: 1.2,
    },
  ],
  dependencies: [
    { id: "KEY_A", label: "Key A", type: "key", requires: [] },
    { id: "LOCK_A", label: "Lock A", type: "lock", requires: ["KEY_A"] },
    { id: "KEY_B", label: "Key B", type: "key", requires: ["LOCK_A"] },
    { id: "POWER_NODE", label: "Bridge Node", type: "mechanism", requires: ["KEY_B"] },
    { id: "KEY_C", label: "Key C", type: "key", requires: ["POWER_NODE"] },
    { id: "EXIT", label: "Exit", type: "exit", requires: ["KEY_C"] },
  ],
  tutorials: {
    KEY_A: "Time your dash past the sweeping laser to grab Key A.",
    default: "Observe beam patterns before crossing. Follow the cyan nodes in your chain.",
  },
};
