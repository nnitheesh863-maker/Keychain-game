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
