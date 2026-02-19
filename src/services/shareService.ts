import * as FileSystem from "expo-file-system/legacy";

import {
  Mode,
  ScoreBreakdown,
  UnlockedBadge,
  WeeklyChallengeProgress,
} from "../types";

type ScoreCardImagePayload = {
  score: number;
  mode: Mode;
  templateName?: string;
  breakdown: ScoreBreakdown;
  weeklyChallenge?: WeeklyChallengeProgress;
  unlockedBadge?: UnlockedBadge | null;
};

const escapeXml = (value: string): string => {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
};

const clampPercent = (value: number): number => {
  return Math.max(0, Math.min(100, Math.round(value)));
};

const renderBreakdownRow = (
  label: string,
  value: number,
  y: number
): string => {
  const clamped = clampPercent(value);
  const fillWidth = (620 * clamped) / 100;
  return `
    <text x="145" y="${y}" fill="#a0a4ad" font-size="34" font-family="sans-serif">${escapeXml(
      label
    )}</text>
    <rect x="280" y="${y - 28}" width="620" height="22" rx="11" fill="#1d212a" />
    <rect x="280" y="${y - 28}" width="${fillWidth}" height="22" rx="11" fill="#f5c842" />
    <text x="930" y="${y}" fill="#f0f0f0" font-size="34" font-family="sans-serif">${clamped}%</text>
  `;
};

export const buildScoreCardSvg = (payload: ScoreCardImagePayload): string => {
  const challengeLine = payload.weeklyChallenge
    ? `${Math.min(payload.weeklyChallenge.progress, payload.weeklyChallenge.target)}/${payload.weeklyChallenge.target} ${payload.weeklyChallenge.title}`
    : "Keep laughing this week";
  const badgeLine = payload.unlockedBadge
    ? `Badge unlocked: ${payload.unlockedBadge.badgeLabel}`
    : "No new badge yet";

  return `
<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#08090c" />
      <stop offset="100%" stop-color="#151b26" />
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#f5c842" />
      <stop offset="100%" stop-color="#ff9f43" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="1080" height="1920" fill="url(#bg)" />

  <rect x="80" y="120" width="920" height="1680" rx="44" fill="#0e1219" stroke="#2a303a" stroke-width="2" />
  <text x="140" y="230" fill="#f5c842" font-size="42" font-family="sans-serif" letter-spacing="2">WHATEVER, LAUGH</text>
  <text x="140" y="290" fill="#a0a4ad" font-size="34" font-family="sans-serif">Score Card</text>

  <text x="140" y="430" fill="#f0f0f0" font-size="44" font-family="sans-serif">${escapeXml(
    payload.mode.toUpperCase()
  )} MODE</text>
  <text x="140" y="540" fill="url(#gold)" font-size="180" font-family="sans-serif" font-weight="700">${clampPercent(
    payload.score
  )}</text>
  <text x="140" y="610" fill="#a0a4ad" font-size="34" font-family="sans-serif">${escapeXml(
    payload.templateName ?? "Template free run"
  )}</text>

  <text x="140" y="760" fill="#f5c842" font-size="34" font-family="sans-serif" letter-spacing="2">BREAKDOWN</text>
  ${renderBreakdownRow("Energy", payload.breakdown.energy, 860)}
  ${renderBreakdownRow("Rhythm", payload.breakdown.rhythm, 940)}
  ${renderBreakdownRow("Pitch", payload.breakdown.pitch, 1020)}

  <rect x="140" y="1120" width="800" height="220" rx="24" fill="#141922" stroke="#2a303a" stroke-width="2" />
  <text x="180" y="1190" fill="#f5c842" font-size="30" font-family="sans-serif">WEEKLY CHALLENGE</text>
  <text x="180" y="1260" fill="#f0f0f0" font-size="34" font-family="sans-serif">${escapeXml(
    challengeLine
  )}</text>
  <text x="180" y="1310" fill="#a0a4ad" font-size="28" font-family="sans-serif">${escapeXml(
    badgeLine
  )}</text>

  <text x="140" y="1650" fill="#6b7080" font-size="28" font-family="sans-serif">Generated on device</text>
</svg>
  `.trim();
};

export const createShareableScoreCardImage = async (
  payload: ScoreCardImagePayload
): Promise<string> => {
  const baseDir = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!baseDir) {
    throw new Error("No writable directory available for share card.");
  }
  const fileUri = `${baseDir}wl-score-card-${Date.now()}.svg`;
  const svg = buildScoreCardSvg(payload);
  await FileSystem.writeAsStringAsync(fileUri, svg, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return fileUri;
};
