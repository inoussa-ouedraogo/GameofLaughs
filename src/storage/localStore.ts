import AsyncStorage from "@react-native-async-storage/async-storage";

import { updateCalibrationProfile } from "../services/calibrationService";
import {
  buildBadgeFromProgress,
  getWeeklyChallengeProgress,
} from "../services/challengesService";
import {
  CalibrationProfile,
  Mode,
  NormalizedFeatures,
  ScoreBreakdown,
  UnlockedBadge,
  WeeklyChallengeProgress,
} from "../types";

export type ScoreEntry = {
  id: string;
  mode: Mode;
  templateName?: string;
  score: number;
  breakdown: ScoreBreakdown;
  createdAt: string;
};

const HISTORY_KEY = "wl_history_v1";
const MIC_ONBOARDED_KEY = "wl_mic_onboarded_v1";
const CALIBRATION_KEY = "wl_calibration_v1";
const BADGES_KEY = "wl_badges_v1";
const MAX_ENTRIES = 50;

export const loadHistory = async (): Promise<ScoreEntry[]> => {
  const data = await AsyncStorage.getItem(HISTORY_KEY);
  if (!data) {
    return [];
  }
  try {
    const parsed = JSON.parse(data) as ScoreEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveHistoryEntry = async (entry: ScoreEntry): Promise<void> => {
  const existing = await loadHistory();
  const next = [entry, ...existing].slice(0, MAX_ENTRIES);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
};

const saveUnlockedBadges = async (badges: UnlockedBadge[]): Promise<void> => {
  await AsyncStorage.setItem(BADGES_KEY, JSON.stringify(badges));
};

export const loadUnlockedBadges = async (): Promise<UnlockedBadge[]> => {
  const data = await AsyncStorage.getItem(BADGES_KEY);
  if (!data) {
    return [];
  }
  try {
    const parsed = JSON.parse(data) as UnlockedBadge[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const unlockWeeklyBadgeIfEligible = async (
  history: ScoreEntry[],
  date: Date = new Date()
): Promise<UnlockedBadge | null> => {
  const progress = getWeeklyChallengeProgress(history, date);
  if (!progress.completed) {
    return null;
  }
  const existing = await loadUnlockedBadges();
  if (existing.some((badge) => badge.id === progress.badgeId)) {
    return null;
  }
  const nextBadge = buildBadgeFromProgress(progress, date.toISOString());
  await saveUnlockedBadges([nextBadge, ...existing]);
  return nextBadge;
};

export const saveHistoryEntryWithChallenge = async (
  entry: ScoreEntry
): Promise<{
  history: ScoreEntry[];
  weeklyChallenge: WeeklyChallengeProgress;
  unlockedBadge: UnlockedBadge | null;
}> => {
  await saveHistoryEntry(entry);
  const history = await loadHistory();
  const date = new Date(entry.createdAt);
  const weeklyChallenge = getWeeklyChallengeProgress(history, date);
  const unlockedBadge = await unlockWeeklyBadgeIfEligible(history, date);
  return { history, weeklyChallenge, unlockedBadge };
};

export const getMicOnboarded = async (): Promise<boolean> => {
  const value = await AsyncStorage.getItem(MIC_ONBOARDED_KEY);
  return value === "true";
};

export const setMicOnboarded = async (value: boolean): Promise<void> => {
  if (value) {
    await AsyncStorage.setItem(MIC_ONBOARDED_KEY, "true");
  } else {
    await AsyncStorage.removeItem(MIC_ONBOARDED_KEY);
  }
};

export const loadCalibrationProfile =
  async (): Promise<CalibrationProfile | null> => {
    const data = await AsyncStorage.getItem(CALIBRATION_KEY);
    if (!data) {
      return null;
    }
    try {
      const parsed = JSON.parse(data) as CalibrationProfile;
      if (!parsed || typeof parsed !== "object") {
        return null;
      }
      if (
        typeof parsed.sampleCount !== "number" ||
        !parsed.min ||
        !parsed.max ||
        typeof parsed.updatedAt !== "string"
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  };

export const saveCalibrationProfile = async (
  profile: CalibrationProfile
): Promise<void> => {
  await AsyncStorage.setItem(CALIBRATION_KEY, JSON.stringify(profile));
};

export const addCalibrationSample = async (
  sample: NormalizedFeatures
): Promise<CalibrationProfile> => {
  const current = await loadCalibrationProfile();
  const next = updateCalibrationProfile(current, sample);
  await saveCalibrationProfile(next);
  return next;
};

export const clearCalibrationProfile = async (): Promise<void> => {
  await AsyncStorage.removeItem(CALIBRATION_KEY);
};
