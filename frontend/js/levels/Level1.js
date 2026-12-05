// ============================================================
// G0015 - KEY CHAIN | Level 1: The First Key (Easy)
// Chain: KEY_A -> LOCK_A -> KEY_B -> BRIDGE_RELAY -> KEY_C -> EXIT
// ============================================================

export const Level1 = {
  id: 1,
  name: "The First Key",
  difficulty: "Easy",
  environment: "Ancient Beginner Vault",
  timeLimit: 90,
  theme: {
    topColor: "#08102A",
    midColor: "#111A3D",
    bottomColor: "#060A18",
    accent: "#00E5FF",
  },
  spawn: { x: 225, y: 710 },
  walls: [
    // Top HUD safety bulkhead
    { x: 18, y: 18, w: 414, h: 72 },
    // Middle divider walls (gap at x: 185..265 for Door A)
    { x: 18, y: 420, w: 167, h: 18 },
    { x: 265, y: 420, w: 167, h: 18 },
    // Chasm walls around Energy Bridge (gap at x: 185..265)
    { x: 18, y: 268, w: 167, h: 36 },
    { x: 265, y: 268, w: 167, h: 36 },
  ],
  doors: [
    {
      id: "DOOR_1",
      label: "Vault Gate A",
      x: 185,
      y: 420,
      w: 80,
      h: 18,
      unlockedBy: "LOCK_A",
    },
  ],
  bridges: [
    {
      id: "BRIDGE_1",
      label: "Energy Bridge",
      x: 185,
