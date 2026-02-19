export const clamp = (value: number, min: number, max: number): number => {
  return Math.min(max, Math.max(min, value));
};

export const mean = (values: number[]): number => {
  if (values.length === 0) {
    return 0;
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  return total / values.length;
};

export const variance = (values: number[], average?: number): number => {
  if (values.length === 0) {
    return 0;
  }
  const avg = average ?? mean(values);
  const sum = values.reduce((acc, value) => acc + Math.pow(value - avg, 2), 0);
  return sum / values.length;
};

export const cosineSimilarity = (a: number[], b: number[]): number => {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) {
    return 0;
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
};

export const normalizeRange = (value: number, min: number, max: number): number => {
  if (max === min) {
    return 0;
  }
  return clamp((value - min) / (max - min), 0, 1);
};
