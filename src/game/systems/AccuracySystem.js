export class AccuracySystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.totalShots = 0;
    this.totalHits = 0;
    this.totalMisses = 0;
    this.headshots = 0;
    this.bodyshots = 0;
  }

  recordShot(hit = false, isHeadshot = false) {
    this.totalShots += 1;
    if (hit) {
      this.totalHits += 1;
      if (isHeadshot) {
        this.headshots += 1;
      } else {
        this.bodyshots += 1;
      }
    } else {
      this.totalMisses += 1;
    }
  }

  getAccuracy() {
    if (this.totalShots === 0) return 0;
    return Math.round(((this.totalHits / this.totalShots) * 100) * 10) / 10;
  }

  getHeadshotPercentage() {
    if (this.totalHits === 0) return 0;
    return Math.round(((this.headshots / this.totalHits) * 100) * 10) / 10;
  }

  getSnapshot() {
    return {
      totalShots: this.totalShots,
      totalHits: this.totalHits,
      totalMisses: this.totalMisses,
      headshots: this.headshots,
      bodyshots: this.bodyshots,
      accuracy: this.getAccuracy(),
      headshotPercentage: this.getHeadshotPercentage(),
    };
  }
}
