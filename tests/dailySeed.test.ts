import { dailyKey, seedDaily } from "../src/utils/dailySeed";

describe("daily seed", () => {
  it("uses local date for key", () => {
    const date = new Date(2026, 0, 29, 12, 0, 0);
    expect(dailyKey(date)).toBe("2026-01-29");
  });

  it("is stable within the same day", () => {
    const a = seedDaily(new Date(2026, 0, 29, 9, 0, 0));
    const b = seedDaily(new Date(2026, 0, 29, 21, 0, 0));
    expect(a).toBe(b);
  });

  it("changes across days", () => {
    const a = seedDaily(new Date(2026, 0, 29, 9, 0, 0));
    const b = seedDaily(new Date(2026, 0, 30, 9, 0, 0));
    expect(a).not.toBe(b);
  });
});
