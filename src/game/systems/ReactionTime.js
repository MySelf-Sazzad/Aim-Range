export class ReactionTimeTracker {
  constructor() {
    this.reset();
  }

  reset() {
    this.reactionTimesMs = [];
    this.killTimesMs = [];
    this.switchTimesMs = [];
    this.lastKillTimestamp = null;
  }

  recordReaction(ms) {
    if (typeof ms === 'number' && Number.isFinite(ms) && ms > 0 && ms < 15000) {
      this.reactionTimesMs.push(Math.round(ms));
    }
  }

  recordKill(spawnTimestampMs, killTimestampMs) {
    if (spawnTimestampMs && killTimestampMs >= spawnTimestampMs) {
      const killDuration = killTimestampMs - spawnTimestampMs;
      if (killDuration < 20000) {
        this.killTimesMs.push(Math.round(killDuration));
      }
    }
    if (this.lastKillTimestamp !== null && killTimestampMs >= this.lastKillTimestamp) {
      const switchTime = killTimestampMs - this.lastKillTimestamp;
      if (switchTime < 15000) {
        this.switchTimesMs.push(Math.round(switchTime));
      }
    }
    this.lastKillTimestamp = killTimestampMs;
  }

  getAverageReactionMs() {
    if (this.reactionTimesMs.length === 0) return 0;
    const sum = this.reactionTimesMs.reduce((a, b) => a + b, 0);
    return Math.round(sum / this.reactionTimesMs.length);
  }

  getBestReactionMs() {
    if (this.reactionTimesMs.length === 0) return 0;
    return Math.min(...this.reactionTimesMs);
  }

  getAverageKillTimeMs() {
    if (this.killTimesMs.length === 0) return 0;
    const sum = this.killTimesMs.reduce((a, b) => a + b, 0);
    return Math.round(sum / this.killTimesMs.length);
  }

  getAverageSwitchTimeMs() {
    if (this.switchTimesMs.length === 0) return 0;
    const sum = this.switchTimesMs.reduce((a, b) => a + b, 0);
    return Math.round(sum / this.switchTimesMs.length);
  }
}
