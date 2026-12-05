// ============================================================
// G0015 - KEY CHAIN | Level 3: The Hidden Connection (Medium)
// Branching Chain:
//   KEY_A -> LOCK_A -> KEY_B (hidden) -> POWER_NODE -> KEY_C (hidden)
//   KEY_D (east lab)
//   KEY_C + KEY_D -> FINAL_GATE -> EXIT
// ============================================================

export const Level3 = {
  id: 3,
  name: "The Hidden Connection",
  difficulty: "Medium",
  environment: "Underground Energy Lab",
  timeLimit: 115,
  theme: {
    topColor: "#0D0E2E",
    midColor: "#191547",
    bottomColor: "#060A18",
    accent: "#00E5FF",
  },
  spawn: { x: 225, y: 715 },
  walls: [
    { x: 18, y: 18, w: 414, h: 72 },
    // Hidden compartment walls enclosing Key B (top-left of mid)
    { x: 18, y: 315, w: 130, h: 16 },
    { x: 132, y: 331, w: 16, h: 98 },
    // East lab divider walls
    { x: 292, y: 560, w: 16, h: 120 },
    // North chasm & final gate wall
    { x: 18, y: 280, w: 167, h: 34 },
    { x: 265, y: 280, w: 167, h: 34 },
    // Final Gate bulkhead
    { x: 18, y: 175, w: 167, h: 16 },
    { x: 265, y: 175, w: 167, h: 16 },
  ],
  doors: [
    {
      id: "HIDDEN_DOOR_A",
      label: "Hidden Compartment",
      x: 18,
      y: 413,
      w: 114,
      h: 16,
      unlockedBy: "LOCK_A",
      isHiddenWall: true,
    },
    {
      id: "FINAL_DOOR",
      label: "Final Vault Gate",
      x: 185,
      y: 175,
      w: 80,
      h: 16,
      unlockedBy: "FINAL_GATE",
    },
  ],
  bridges: [
    {
      id: "BRIDGE_LAB",
      label: "Lab Energy Bridge",
      x: 185,
      y: 280,
      w: 80,
      h: 34,
      activatedBy: "POWER_NODE",
    },
  ],
  keys: [
    { id: "KEY_A", label: "Key A", x: 90, y: 635, color: "#FFB300" },
    { id: "KEY_B", label: "Key B", x: 76, y: 365, color: "#FFD54F" },
    { id: "KEY_D", label: "Key D", x: 370, y: 645, color: "#FFD54F" },
    { id: "KEY_C", label: "Key C", x: 360, y: 225, color: "#FFB300" },
  ],
