import {
  Mode,
  ScoreResult,
  UnlockedBadge,
  WeeklyChallengeProgress,
} from "../types";

export type RootStackParamList = {
  Welcome: undefined;
  Permission: undefined;
  Onboarding: undefined;
  Calibration: undefined;
  ModeSelect: undefined;
  DuelSetup: undefined;
  DuelResult: {
    playerOneScore: number;
    playerTwoScore: number;
  };
  ImitateSetup: undefined;
  TogetherSetup: undefined;
  DailySetup: undefined;
  ModeIntro: { mode: Mode };
  Record: { mode: Mode; templateId?: string; templateAudioKey?: string };
  Results: {
    result: ScoreResult;
    mode: Mode;
    templateName?: string;
    templateId?: string;
    templateAudioKey?: string;
    weeklyChallenge?: WeeklyChallengeProgress;
    unlockedBadge?: UnlockedBadge | null;
  };
  Score: {
    result: ScoreResult;
    mode: Mode;
    templateName?: string;
    templateId?: string;
    templateAudioKey?: string;
    weeklyChallenge?: WeeklyChallengeProgress;
    unlockedBadge?: UnlockedBadge | null;
  };
  Stats: undefined;
};
