import {
  getBreakdownImprovement,
  getModeTrends,
  getRollingAverageSeries,
} from "../src/services/statsService";
import { Mode } from "../src/types";

type Entry = {
  mode: Mode;
  score: number;
  createdAt: string;
  breakdown: {
    energy: number;
    rhythm: number;
    pitch: number;
  };
};

const entry = (
  mode: Mode,
  score: number,
  createdAt: string,
  energy = score,
  rhythm = score,
  pitch = score
): Entry => ({
  mode,
  score,
  createdAt,
  breakdown: { energy, rhythm, pitch },
});

describe("stats service", () => {
  it("computes per-mode trends with recent delta", () => {
    const history: Entry[] = [
      entry("Imitate", 30, "2026-02-10T10:00:00.000Z"),
      entry("Imitate", 40, "2026-02-11T10:00:00.000Z"),
      entry("Imitate", 75, "2026-02-12T10:00:00.000Z"),
      entry("Imitate", 80, "2026-02-13T10:00:00.000Z"),
      entry("Together", 65, "2026-02-12T11:00:00.000Z"),
      entry("Daily", 55, "2026-02-12T12:00:00.000Z"),
    ];

    const trends = getModeTrends(history, 2);
    const imitate = trends.find((item) => item.mode === "Imitate");
    expect(imitate).toBeDefined();
    expect(imitate?.averageScore).toBe(56);
    expect(imitate?.recentScores).toEqual([75, 80]);
    expect(imitate?.deltaVsPreviousWindow).toBeGreaterThan(0);
  });

  it("builds rolling average series in chronological order", () => {
    const history: Entry[] = [
      entry("Daily", 20, "2026-02-10T10:00:00.000Z"),
      entry("Daily", 40, "2026-02-11T10:00:00.000Z"),
      entry("Daily", 60, "2026-02-12T10:00:00.000Z"),
      entry("Daily", 80, "2026-02-13T10:00:00.000Z"),
    ];
    const series = getRollingAverageSeries(history, 2, 10);
    expect(series).toHaveLength(4);
    expect(series[0].rollingAverage).toBe(20);
    expect(series[1].rollingAverage).toBe(30);
    expect(series[2].rollingAverage).toBe(50);
    expect(series[3].rollingAverage).toBe(70);
  });

  it("computes breakdown improvement between early and recent runs", () => {
    const history: Entry[] = [
      entry("Together", 40, "2026-02-10T10:00:00.000Z", 30, 35, 40),
      entry("Together", 45, "2026-02-11T10:00:00.000Z", 35, 40, 45),
      entry("Together", 50, "2026-02-12T10:00:00.000Z", 40, 45, 50),
      entry("Together", 70, "2026-02-13T10:00:00.000Z", 65, 70, 75),
      entry("Together", 75, "2026-02-14T10:00:00.000Z", 70, 75, 80),
      entry("Together", 80, "2026-02-15T10:00:00.000Z", 75, 80, 85),
    ];
    const diff = getBreakdownImprovement(history, 3);
    expect(diff.energyDelta).toBeGreaterThan(0);
    expect(diff.rhythmDelta).toBeGreaterThan(0);
    expect(diff.pitchDelta).toBeGreaterThan(0);
    expect(diff.overallDelta).toBeGreaterThan(0);
  });
});
