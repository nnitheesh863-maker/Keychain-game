// ============================================================
// G0015 - KEY CHAIN | Level 5: The Master Key Protocol (Hard)
// Master Chain:
//   KEY_A -> LOCK_A -> KEY_B
//   KEY_C -> ENERGY_CORE
//   KEY_B + ENERGY_CORE -> KEY_D -> SECURITY_TERMINAL
//   SECURITY_TERMINAL + KEY_E -> MASTER_LOCK -> EXIT
// ============================================================

export const Level5 = {
  id: 5,
  name: "The Master Key Protocol",
  difficulty: "Hard",
  environment: "Grand Master Vault",
  timeLimit: 150,
  theme: {
    topColor: "#140826",
    midColor: "#1D1142",
    bottomColor: "#060A18",
    accent: "#00E5FF",
  },
  spawn: { x: 225, y: 730 },
  walls: [
    { x: 18, y: 18, w: 414, h: 72 },
    // West Key B chamber
    { x: 132, y: 370, w: 16, h: 95 },
    { x: 18, y: 355, w: 130, h: 16 },
    // East Chasm with Energy Bridge (x: 320..400) & North-East Chamber Wall
    { x: 295, y: 311, w: 16, h: 147 },
    { x: 295, y: 458, w: 25, h: 30 },
    { x: 400, y: 458, w: 32, h: 30 },
    // Central separation wall below Security Terminal
    { x: 18, y: 295, w: 167, h: 16 },
    { x: 265, y: 295, w: 167, h: 16 },
    // Final Master Vault Bulkhead
    { x: 18, y: 170, w: 167, h: 16 },
    { x: 265, y: 170, w: 167, h: 16 },
  ],
  doors: [
    {
      id: "WEST_LOCK_DOOR",
      label: "Sector A Gate",
      x: 18,
      y: 465,
      w: 114,
      h: 16,
      unlockedBy: "LOCK_A",
    },
    {
      id: "MASTER_DOOR",
      label: "Master Vault Gate",
      x: 185,
      y: 170,
      w: 80,
      h: 16,
      unlockedBy: "MASTER_LOCK",
    },
  ],
  bridges: [
    {
      id: "EAST_BRIDGE",
      label: "Core Relay Bridge",
      x: 320,
      y: 458,
      w: 80,
      h: 30,
      activatedBy: "ENERGY_CORE",
    },
  ],
  keys: [
    { id: "KEY_A", label: "Key A", x: 75, y: 660, color: "#FFB300" },
    { id: "KEY_C", label: "Key C", x: 375, y: 660, color: "#FFD54F" },
    { id: "KEY_B", label: "Key B", x: 75, y: 412, color: "#FFB300" },
    { id: "KEY_D", label: "Key D", x: 365, y: 392, color: "#FFD54F" },
    { id: "KEY_E", label: "Key E", x: 225, y: 405, color: "#FFB300" },
  ],
  locks: [
    { id: "LOCK_A", label: "Lock A", kind: "lock", x: 75, y: 545 },
    { id: "ENERGY_CORE", label: "Energy Core", kind: "energy_core", x: 365, y: 545 },
    { id: "SECURITY_TERMINAL", label: "Terminal", kind: "terminal", x: 95, y: 235 },
    { id: "MASTER_LOCK", label: "Master Lock", kind: "master_lock", x: 355, y: 235 },
  ],
  exit: { id: "EXIT", label: "Exit", x: 225, y: 125, radius: 24 },
  hazards: [
    // Timed electric barrier on West lower approach
    {
      type: "timed_barrier",
      x: 35,
      y: 598,
      w: 92,
      h: 16,
      period: 3.4,
      activeDuration: 1.4,
      offset: 0.2,
    },
    // Moving laser on East lower approach
    {
      type: "moving_laser",
      x1: 305,
      y1: 595,
      x2: 415,
      y2: 595,
      dx: 0,
      dy: 35,
      speed: 1.9,
      phase: 0.5,
    },
    // Sentinel patrolling middle plaza
    {
      type: "sentinel",
      radius: 13,
      speed: 88,
      detectRadius: 92,
      waypoints: [
        { x: 165, y: 605 },
        { x: 285, y: 605 },
        { x: 285, y: 515 },
        { x: 165, y: 515 },
      ],
    },
    // Rotating beam guarding Key E
    {
      type: "rotating_beam",
      cx: 225,
      cy: 345,
      length: 56,
      angularSpeed: 1.55,
      startAngle: 0.6,
    },
    // Collapsing floor tiles along upper Security Terminal -> Master Lock lane
    { type: "collapsing_tile", x: 198, y: 220, w: 54, h: 42, crackDuration: 0.8, respawnDuration: 2.6 },
    // Upper corridor laser grid sweep
    {
      type: "moving_laser",
      x1: 270,
      y1: 205,
      x2: 270,
      y2: 278,
      dx: 45,
      dy: 0,
      speed: 1.7,
      phase: 1.1,
    },
    // Security scanner watching center-left upper hall
    {
      type: "scanner",
      cx: 165,
      cy: 215,
      range: 75,
      coneHalfAngle: 0.3,
      angularSpeed: -1.4,
      startAngle: 0.4,
    },
  ],
  dependencies: [
    { id: "KEY_A", label: "Key A", type: "key", requires: [] },
    { id: "LOCK_A", label: "Lock A", type: "lock", requires: ["KEY_A"] },
    { id: "KEY_B", label: "Key B", type: "key", requires: ["LOCK_A"] },
    { id: "KEY_C", label: "Key C", type: "key", requires: [] },
    { id: "ENERGY_CORE", label: "Energy Core", type: "mechanism", requires: ["KEY_C"] },
    { id: "KEY_D", label: "Key D", type: "key", requires: ["KEY_B", "ENERGY_CORE"] },
    { id: "KEY_E", label: "Key E", type: "key", requires: [] },
    { id: "SECURITY_TERMINAL", label: "Terminal", type: "mechanism", requires: ["KEY_D"] },
    {
      id: "MASTER_LOCK",
      label: "Master Lock",
      type: "lock",
      requires: ["SECURITY_TERMINAL", "KEY_E"],
    },
    { id: "EXIT", label: "Exit", type: "exit", requires: ["MASTER_LOCK"] },
  ],
  tutorials: {
    default: "Master Protocol: Align both key chains through Key D & Terminal, combine with Key E at Master Lock!",
  },
};
