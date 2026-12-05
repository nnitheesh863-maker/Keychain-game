const LEVELS_CATALOG = [
  {
    id: 1,
    name: "The First Key",
    difficulty: "Easy",
    environment: "Ancient Beginner Vault",
    timeLimit: 90,
    keyCount: 3,
    lockCount: 1,
    minClearTimeSec: 3,
  },
  {
    id: 2,
    name: "The Moving Vault",
    difficulty: "Easy",
    environment: "Neon Mechanical Vault",
    timeLimit: 100,
    keyCount: 3,
    lockCount: 2,
    minClearTimeSec: 4,
  },
  {
    id: 3,
    name: "The Hidden Connection",
    difficulty: "Medium",
    environment: "Underground Energy Lab",
    timeLimit: 115,
    keyCount: 4,
    lockCount: 3,
    minClearTimeSec: 5,
  },
  {
    id: 4,
    name: "The Collapsing Chain",
    difficulty: "Medium",
    environment: "High-Security Unstable Vault",
    timeLimit: 125,
    keyCount: 4,
    lockCount: 3,
    minClearTimeSec: 6,
  },
  {
    id: 5,
    name: "The Master Key Protocol",
    difficulty: "Hard",
    environment: "Grand Master Vault",
    timeLimit: 150,
    keyCount: 5,
    lockCount: 4,
    minClearTimeSec: 8,
  },
];

function getLevelMeta(levelId) {
  return LEVELS_CATALOG.find((l) => l.id === Number(levelId)) || null;
}

/**
 * Computes maximum legitimate score for server-side anti-tamper validation.
 */
function computeMaxScoreForLevel(meta) {
  const keyPts = meta.keyCount * 150;
  const lockPts = meta.lockCount * 200;
  const maxTimeBonus = Math.round((meta.timeLimit - meta.minClearTimeSec) * 12);
  const perfectBonuses = 300 + 200;
  return keyPts + lockPts + maxTimeBonus + perfectBonuses;
}

module.exports = {
  LEVELS_CATALOG,
  getLevelMeta,
  computeMaxScoreForLevel,
};
