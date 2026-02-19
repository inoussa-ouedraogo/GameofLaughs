import { Mode, ScoreBreakdown } from "../types";

type StatsEntry = {
  mode: Mode;
  score: number;
  breakdown: ScoreBreakdown;
  createdAt: string;
};

export type ModeTrend = {
  mode: Mode;
  averageScore: number;
  totalRuns: number;
  recentScores: number[];
  deltaVsPreviousWindow: number;
};

export type RollingAveragePoint = {
  score: number;
  rollingAverage: number;
  createdAt: string;
};

export type BreakdownImprovement = {
  energyDelta: number;
  rhythmDelta: number;
  pitchDelta: number;
  overallDelta: number;
};

const byDateAsc = (entries: StatsEntry[]): StatsEntry[] => {
  return [...entries].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
};

const round = (value: number): number => Math.round(value);

const average = (values: number[]): number => {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, item) => sum + item, 0) / values.length;
};

export const getModeTrends = (
  entries: StatsEntry[],
  windowSize = 3
): ModeTrend[] => {
  const ordered = byDateAsc(entries);
  const modes: Mode[] = ["Imitate", "Together", "Daily"];

  return modes.map((mode) => {
    const items = ordered.filter((entry) => entry.mode === mode);
    const scores = items.map((item) => item.score);
    const recent = scores.slice(-windowSize);
    const previous = scores.slice(-(windowSize * 2), -windowSize);
    return {
      mode,
      averageScore: round(average(scores)),
      totalRuns: scores.length,
      recentScores: recent,
      deltaVsPreviousWindow: round(average(recent) - average(previous)),
    };
  });
};

export const getRollingAverageSeries = (
  entries: StatsEntry[],
  windowSize = 5,
  limit = 18
): RollingAveragePoint[] => {
  const ordered = byDateAsc(entries).slice(-limit);
  return ordered.map((entry, index) => {
    const start = Math.max(0, index - windowSize + 1);
    const bucket = ordered.slice(start, index + 1).map((item) => item.score);
    return {
      score: entry.score,
      rollingAverage: round(average(bucket)),
      createdAt: entry.createdAt,
    };
  });
};

const averageBreakdown = (items: ScoreBreakdown[]): ScoreBreakdown => {
  if (items.length === 0) {
    return { energy: 0, rhythm: 0, pitch: 0 };
  }
  return {
    energy: average(items.map((item) => item.energy)),
    rhythm: average(items.map((item) => item.rhythm)),
    pitch: average(items.map((item) => item.pitch)),
  };
};

export const getBreakdownImprovement = (
  entries: StatsEntry[],
  sampleSize = 6
): BreakdownImprovement => {
  const ordered = byDateAsc(entries);
  const breakdowns = ordered.map((entry) => entry.breakdown);
  const first = averageBreakdown(breakdowns.slice(0, sampleSize));
  const last = averageBreakdown(breakdowns.slice(-sampleSize));

  const energyDelta = round(last.energy - first.energy);
  const rhythmDelta = round(last.rhythm - first.rhythm);
  const pitchDelta = round(last.pitch - first.pitch);
  return {
    energyDelta,
    rhythmDelta,
    pitchDelta,
    overallDelta: round((energyDelta + rhythmDelta + pitchDelta) / 3),
  };
};
