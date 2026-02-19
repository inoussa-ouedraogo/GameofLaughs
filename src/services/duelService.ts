export type DuelWinner = "player1" | "player2" | "tie";

export const resolveDuelWinner = (
  playerOneScore: number,
  playerTwoScore: number
): DuelWinner => {
  if (playerOneScore === playerTwoScore) {
    return "tie";
  }
  return playerOneScore > playerTwoScore ? "player1" : "player2";
};
