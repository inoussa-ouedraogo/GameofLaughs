import { getDailyDifficultyProfile } from "../src/services/dailyDifficultyService";
import { Mode } from "../src/types";

type Entry = {
  mode: Mode;
  score: number;
  createdAt: string;
};

const dailyEntry = (score: number, createdAt: string): Entry => ({
  mode: "Daily",
  score,
  createdAt,
});

describe("daily difficulty service", () => {
  it("returns easy profile with no daily history", () => {
    const profile = getDailyDifficultyProfile([]);
    expect(profile.level).toBe("Easy");
    expect(profile.dailyStreak).toBe(0);
    expect(profile.sampleCount).toBe(0);
    expect(profile.toleranceScale).toBeGreaterThanOrEqual(1);
    expect(profile.nextLevelHint).toContain("To reach Normal");
  });

  it("ramps up difficulty with high daily streak and performance", () => {
    const history: Entry[] = [
      dailyEntry(90, "2026-02-14T09:00:00.000Z"),
      dailyEntry(88, "2026-02-13T09:00:00.000Z"),
      dailyEntry(92, "2026-02-12T09:00:00.000Z"),
      dailyEntry(86, "2026-02-11T09:00:00.000Z"),
      dailyEntry(89, "2026-02-10T09:00:00.000Z"),
      dailyEntry(91, "2026-02-09T09:00:00.000Z"),
      { mode: "Imitate", score: 70, createdAt: "2026-02-14T10:00:00.000Z" },
    ];

    const profile = getDailyDifficultyProfile(history);
    expect(profile.dailyStreak).toBe(6);
    expect(profile.recentAverage).toBeGreaterThanOrEqual(88);
    expect(profile.level === "Hard" || profile.level === "Expert").toBe(true);
    expect(profile.toleranceScale).toBeLessThan(1);
    expect(profile.nextLevelHint.length).toBeGreaterThan(0);
  });

  it("reaches normal after several mid scores", () => {
    const history: Entry[] = [
      dailyEntry(64, "2026-02-14T09:00:00.000Z"),
      dailyEntry(62, "2026-02-14T08:00:00.000Z"),
      dailyEntry(61, "2026-02-13T09:00:00.000Z"),
    ];
    const profile = getDailyDifficultyProfile(history);
    expect(profile.level === "Normal" || profile.level === "Hard").toBe(true);
  });
});
