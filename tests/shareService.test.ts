import { buildScoreCardSvg } from "../src/services/shareService";

describe("share service", () => {
  it("builds SVG content with score and breakdown data", () => {
    const svg = buildScoreCardSvg({
      score: 87,
      mode: "Imitate",
      templateName: "Villain",
      breakdown: {
        energy: 80,
        rhythm: 85,
        pitch: 90,
      },
      weeklyChallenge: {
        id: "weekly_highscore",
        weekKey: "2026-02-09",
        title: "High Score Hunter",
        description: "Hit 80+ score 3 times this week.",
        badgeLabel: "80+",
        progress: 2,
        target: 3,
        completed: false,
        badgeId: "2026-02-09_weekly_highscore",
      },
      unlockedBadge: null,
    });

    expect(svg).toContain("<svg");
    expect(svg).toContain("87");
    expect(svg).toContain("IMITATE MODE");
    expect(svg).toContain("Energy");
    expect(svg).toContain("High Score Hunter");
  });
});
