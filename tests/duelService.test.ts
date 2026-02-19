import { resolveDuelWinner } from "../src/services/duelService";

describe("duel service", () => {
  it("returns player1 when first score is higher", () => {
    expect(resolveDuelWinner(82, 74)).toBe("player1");
  });

  it("returns player2 when second score is higher", () => {
    expect(resolveDuelWinner(66, 77)).toBe("player2");
  });

  it("returns tie when scores are equal", () => {
    expect(resolveDuelWinner(70, 70)).toBe("tie");
  });
});
