export type DailyMood = {
  id: "happy" | "calm" | "chaos" | "sad" | "exhausted";
  label: string;
  description: string;
};

export const DAILY_MOODS: DailyMood[] = [
  { id: "happy", label: "Happy", description: "Bright and playful." },
  { id: "calm", label: "Calm", description: "Soft and chill." },
  { id: "chaos", label: "Chaos", description: "Loud and wild." },
  { id: "sad", label: "Sad", description: "Low and slow." },
  { id: "exhausted", label: "Exhausted", description: "Tired but trying." },
];
