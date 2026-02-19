import {
  buildBadgeFromProgress,
  getWeekKey,
  getWeeklyChallengeProgress,
} from "../src/services/challengesService";
import { Mode } from "../src/types";

type Entry = {
  mode: Mode;
  score: number;
  createdAt: string;
};

const matchesChallenge = (challengeId: string, entry: Entry): boolean => {
  if (challengeId === "weekly_volume" || challengeId === "weekly_warmup") {
    return true;
  }
  if (challengeId === "weekly_daily") {
    return entry.mode === "Daily";
  }
  if (challengeId === "weekly_imitate") {
    return entry.mode === "Imitate";
  }
  if (challengeId === "weekly_together") {
    return entry.mode === "Together";
  }
  if (challengeId === "weekly_highscore") {
    return entry.score >= 80;
  }
  if (challengeId === "weekly_perfectionist") {
    return entry.score >= 90;
  }
  if (challengeId === "weekly_variety") {
    return true;
  }
  return false;
};

describe("challenges service", () => {
  it("uses a stable week key starting on Monday", () => {
    const monday = getWeekKey(new Date("2026-02-09T08:00:00"));
    const saturday = getWeekKey(new Date("2026-02-14T23:00:00"));
    const nextMonday = getWeekKey(new Date("2026-02-16T08:00:00"));

    expect(monday).toBe("2026-02-09");
    expect(saturday).toBe("2026-02-09");
    expect(nextMonday).toBe("2026-02-16");
  });

  it("computes progress only from current week", () => {
    const now = new Date("2026-02-14T12:00:00");
    const weekKey = getWeekKey(now);
    const history: Entry[] = [
      { mode: "Daily", score: 65, createdAt: "2026-02-10T09:00:00" },
      { mode: "Imitate", score: 90, createdAt: "2026-02-11T09:00:00" },
      { mode: "Together", score: 78, createdAt: "2026-02-12T09:00:00" },
      { mode: "Daily", score: 82, createdAt: "2026-02-13T09:00:00" },
      { mode: "Daily", score: 70, createdAt: "2026-02-03T09:00:00" },
    ];

    const progress = getWeeklyChallengeProgress(history, now);
    const expected = history
      .filter((entry) => getWeekKey(new Date(entry.createdAt)) === weekKey)
      .filter((entry) => matchesChallenge(progress.id, entry)).length;

    expect(progress.progress).toBe(expected);
    expect(progress.target).toBeGreaterThan(0);
    expect(progress.badgeId).toContain(progress.id);
  });

  it("builds badge data from a completed challenge", () => {
    const progress = getWeeklyChallengeProgress([], new Date("2026-02-14"));
    const completed = {
      ...progress,
      progress: progress.target,
      completed: true,
    };
    const badge = buildBadgeFromProgress(
      completed,
      "2026-02-14T00:00:00.000Z"
    );

    expect(badge.id).toBe(completed.badgeId);
    expect(badge.challengeId).toBe(completed.id);
    expect(badge.badgeLabel).toBe(completed.badgeLabel);
  });
});
