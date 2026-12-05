// ============================================================
// G0015 - KEY CHAIN | Level 4: The Collapsing Chain (Medium)
// Multi-Branch Chain:
//   KEY_A -> LOCK_A -> KEY_B
//   KEY_C -> POWER_NODE
//   KEY_B + POWER_NODE -> KEY_D -> FINAL_GATE -> EXIT
// ============================================================

export const Level4 = {
  id: 4,
  name: "The Collapsing Chain",
  difficulty: "Medium",
  environment: "High-Security Unstable Vault",
  timeLimit: 125,
  theme: {
    topColor: "#140B29",
    midColor: "#1F1340",
    bottomColor: "#060A18",
    accent: "#00E5FF",
  },
  spawn: { x: 225, y: 720 },
  walls: [
    { x: 18, y: 18, w: 414, h: 72 },
    // West compartment for Key B
    { x: 132, y: 345, w: 16, h: 85 },
    { x: 18, y: 330, w: 130, h: 16 },
    // East wing pillar
    { x: 305, y: 405, w: 16, h: 80 },
    // Upper chasm with Energy Bridge
    { x: 18, y: 300, w: 167, h: 32 },
    { x: 265, y: 300, w: 167, h: 32 },
    // Final gate wall
    { x: 18, y: 175, w: 167, h: 16 },
    { x: 265, y: 175, w: 167, h: 16 },
  ],
  doors: [
    {
      id: "WEST_DOOR",
      label: "West Vault Door",
      x: 18,
      y: 425,
      w: 114,
      h: 16,
      unlockedBy: "LOCK_A",
    },
    {
      id: "EXIT_DOOR",
      label: "High-Security Gate",
      x: 185,
      y: 175,
      w: 80,
      h: 16,
      unlockedBy: "FINAL_GATE",
    },
  ],
  bridges: [
    {
      id: "BRIDGE_4",
      label: "Core Bridge",
      x: 185,
      y: 300,
      w: 80,
      h: 32,
      activatedBy: "POWER_NODE",
    },
  ],
  keys: [
    { id: "KEY_A", label: "Key A", x: 75, y: 630, color: "#FFB300" },
    { id: "KEY_C", label: "Key C", x: 375, y: 630, color: "#FFD54F" },
    { id: "KEY_B", label: "Key B", x: 75, y: 382, color: "#FFB300" },
    { id: "KEY_D", label: "Key D", x: 225, y: 235, color: "#FFD54F" },
  ],
  locks: [
    { id: "LOCK_A", label: "Lock A", kind: "lock", x: 75, y: 500 },
    { id: "POWER_NODE", label: "Power Node", kind: "power_node", x: 375, y: 495 },
    { id: "FINAL_GATE", label: "Final Gate", kind: "master_lock", x: 345, y: 235 },
  ],
  exit: { id: "EXIT", label: "Exit", x: 225, y: 126, radius: 24 },
  hazards: [
    // Collapsing unstable floor tiles on West & East approaches
    { type: "collapsing_tile", x: 50, y: 550, w: 54, h: 40, crackDuration: 0.9, respawnDuration: 2.8 },
    { type: "collapsing_tile", x: 346, y: 550, w: 54, h: 40, crackDuration: 0.9, respawnDuration: 2.8 },
    { type: "collapsing_tile", x: 198, y: 360, w: 54, h: 42, crackDuration: 0.85, respawnDuration: 2.8 },
    // Timed electric barriers in middle cross-lanes
    {
      type: "timed_barrier",
      x: 145,
      y: 590,
      w: 160,
      h: 16,
      period: 3.4,
      activeDuration: 1.4,
      offset: 0,
    },
    // Sentinel AI Drone patrolling center vault
    {
      type: "sentinel",
      radius: 13,
      speed: 78,
      detectRadius: 86,
      waypoints: [
        { x: 175, y: 520 },
        { x: 275, y: 520 },
        { x: 275, y: 445 },
        { x: 175, y: 445 },
      ],
    },
    // Twin flanking rotating beams in upper bay
    {
      type: "rotating_beam",
      cx: 110,
      cy: 235,
      length: 62,
      angularSpeed: 1.3,
      startAngle: 0,
    },
  ],
  dependencies: [
    { id: "KEY_A", label: "Key A", type: "key", requires: [] },
    { id: "LOCK_A", label: "Lock A", type: "lock", requires: ["KEY_A"] },
    { id: "KEY_B", label: "Key B", type: "key", requires: ["LOCK_A"] },
    { id: "KEY_C", label: "Key C", type: "key", requires: [] },
    { id: "POWER_NODE", label: "Power Node", type: "mechanism", requires: ["KEY_C"] },
    { id: "KEY_D", label: "Key D", type: "key", requires: ["KEY_B", "POWER_NODE"] },
    { id: "FINAL_GATE", label: "Final Gate", type: "lock", requires: ["KEY_D"] },
    { id: "EXIT", label: "Exit", type: "exit", requires: ["FINAL_GATE"] },
  ],
  tutorials: {
    default: "Keep moving over cracking floor tiles! Complete both West (Key B) and East (Power Node) branches to unlock Key D.",
  },
};
