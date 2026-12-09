import { AccuracySystem } from './AccuracySystem.js';
import { ReactionTimeTracker } from './ReactionTime.js';

export class ScoreSystem {
  constructor() {
    this.accuracy = new AccuracySystem();
    this.reaction = new ReactionTimeTracker();
    this.reset();
  }

  reset() {
    this.score = 0;
    this.targetsDestroyed = 0;
    this.targetsMissed = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.trackingOnTargetSeconds = 0;
    this.trackingTotalSeconds = 0;
    this.elapsedSeconds = 0;
    this.accuracy.reset();
    this.reaction.reset();
  }

  addScore(points) {
    this.score = Math.max(0, Math.round(this.score + points));
  }

  recordHit({ isHeadshot = false, destroyed = false, points = 100, reactionMs = null, spawnTimeMs = null, hitTimeMs = null }) {
    this.accuracy.recordShot(true, isHeadshot);
    if (points > 0) {
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const streakBonus = Math.min(50, (this.streak - 1) * 5);
      this.addScore(points + streakBonus);
    }
    if (reactionMs !== null) {
      this.reaction.recordReaction(reactionMs);
    }
    if (destroyed) {
      this.targetsDestroyed += 1;
      this.reaction.recordKill(spawnTimeMs, hitTimeMs || performance.now());
    }
  }

  recordMiss(penalty = 0) {
    this.accuracy.recordShot(false, false);
    this.streak = 0;
    if (penalty > 0) {
      this.addScore(-penalty);
    }
  }

  recordExpiredTarget() {
    this.targetsMissed += 1;
    this.streak = 0;
  }

  recordTrackingTick(dt, isOnTarget) {
    this.trackingTotalSeconds += dt;
    if (isOnTarget) {
      this.trackingOnTargetSeconds += dt;
      this.addScore(dt * 420);
    }
  }

  getTrackingAccuracy() {
    if (this.trackingTotalSeconds <= 0) return 0;
    return Math.round((this.trackingOnTargetSeconds / this.trackingTotalSeconds) * 1000) / 10;
  }

  getScorePerMinute() {
    if (this.elapsedSeconds <= 0.5) return 0;
    return Math.round((this.score / this.elapsedSeconds) * 60);
  }

  getShotsPerMinute() {
    if (this.elapsedSeconds <= 0.5) return 0;
    return Math.round((this.accuracy.totalShots / this.elapsedSeconds) * 60);
  }

  getSummary(isTrackingMode = false) {
    const acc = this.accuracy.getSnapshot();
    const avgReactionMs = this.reaction.getAverageReactionMs();
    const bestReactionMs = this.reaction.getBestReactionMs();
    const avgKillTimeMs = this.reaction.getAverageKillTimeMs();
    const avgSwitchTimeMs = this.reaction.getAverageSwitchTimeMs();

    return {
      score: Math.round(this.score),
      totalShots: acc.totalShots,
      totalHits: acc.totalHits,
      totalMisses: acc.totalMisses,
      accuracy: isTrackingMode ? this.getTrackingAccuracy() : acc.accuracy,
      rawShotAccuracy: acc.accuracy,
      trackingPercentage: this.getTrackingAccuracy(),
      headshots: acc.headshots,
      bodyshots: acc.bodyshots,
      headshotPercentage: acc.headshotPercentage,
      targetsDestroyed: this.targetsDestroyed,
      targetsMissed: this.targetsMissed,
      bestStreak: this.bestStreak,
      avgReactionMs,
      bestReactionMs,
      avgKillTimeMs,
      avgSwitchTimeMs,
      scorePerMinute: this.getScorePerMinute(),
      shotsPerMinute: this.getShotsPerMinute(),
      durationSeconds: Math.round(this.elapsedSeconds),
    };
  }
}
