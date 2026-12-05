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
      y: 268,
      w: 80,
      h: 36,
      activatedBy: "KEY_B",
    },
  ],
  keys: [
    { id: "KEY_A", label: "Key A", x: 105, y: 600, color: "#FFB300" },
    { id: "KEY_B", label: "Key B", x: 345, y: 600, color: "#FFD54F" },
    { id: "KEY_C", label: "Key C", x: 225, y: 215, color: "#FFB300" },
  ],
  locks: [
    {
      id: "LOCK_A",
      label: "Lock A",
      kind: "lock",
      x: 225,
      y: 495,
    },
  ],
  exit: {
    id: "EXIT",
    label: "Exit",
    x: 225,
    y: 145,
    radius: 24,
  },
  hazards: [],
  dependencies: [
    { id: "KEY_A", label: "Key A", type: "key", requires: [] },
    { id: "LOCK_A", label: "Lock A", type: "lock", requires: ["KEY_A"] },
    { id: "KEY_B", label: "Key B", type: "key", requires: ["LOCK_A"] },
    { id: "KEY_C", label: "Key C", type: "key", requires: ["KEY_B"] },
    { id: "EXIT", label: "Exit", type: "exit", requires: ["KEY_C"] },
  ],
  tutorials: {
    KEY_A: "Move with WASD/Arrows or joystick. Collect Key A first (Key B is dependency-locked!).",
    LOCK_A: "Bring Key A to Lock A in the center to open Vault Gate A and unlock Key B.",
    KEY_B: "Great! Now collect Key B to energize the plasma bridge across the chasm.",
    KEY_C: "Cross the energized bridge and collect Key C to unseal the Vault Exit.",
    EXIT: "All locks cleared! Step into the emerald Exit portal.",
  },
};
