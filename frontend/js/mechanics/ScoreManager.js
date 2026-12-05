// ============================================================
// G0015 - KEY CHAIN | Score, Penalties & Star Rating Manager
// ============================================================

export class ScoreManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.keysCollected = 0;
    this.locksUnlocked = 0;
    this.wrongAttempts = 0;
    this.damageTaken = 0;
  }

  awardKey() {
    this.keysCollected += 1;
    this.score += 150;
  }

  awardLock() {
    this.locksUnlocked += 1;
    this.score += 200;
  }

  applyWrongOrderPenalty() {
    this.wrongAttempts += 1;
    this.score = Math.max(0, this.score - 50);
  }

  applyDamagePenalty() {
    this.damageTaken += 1;
    this.score = Math.max(0, this.score - 75);
  }

  finalizeLevel(timeRemaining, timeLimit) {
    const timeBonus = Math.round(Math.max(0, timeRemaining) * 12);
    const noDamageBonus = this.damageTaken === 0 ? 300 : 0;
    const cleanChainBonus = this.wrongAttempts === 0 ? 200 : 0;

    const finalScore = Math.max(
      100,
      this.score + timeBonus + noDamageBonus + cleanChainBonus,
    );
    this.score = finalScore;

    const timeRatio = timeLimit > 0 ? timeRemaining / timeLimit : 0;
    let stars = 1;
    if (timeRatio >= 0.25 && this.damageTaken <= 1) stars = 2;
    if (timeRatio >= 0.4 && this.damageTaken === 0 && this.wrongAttempts <= 1) {
      stars = 3;
    }

    return {
      score: finalScore,
      timeBonus,
      noDamageBonus,
      cleanChainBonus,
      stars,
      keysCollected: this.keysCollected,
      damageTaken: this.damageTaken,
      wrongAttempts: this.wrongAttempts,
    };
  }
}
