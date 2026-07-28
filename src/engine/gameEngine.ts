import type { DartScore, DartSection, OutMode, GameType } from '../types/game';

// ─── Constants ────────────────────────────────────────────────────────────────

/** Scores achievable with 3 darts that are IMPOSSIBLE in a single turn */
const IMPOSSIBLE_3_DART_SCORES = new Set([163, 166, 169, 172, 173, 175, 176, 178, 179]);

// ─── Dart Score Helpers ───────────────────────────────────────────────────────

export function calcDartPoints(section: DartSection): number {
  switch (section.type) {
    case 'Single': return section.value;
    case 'Double': return section.value * 2;
    case 'Triple': return section.value * 3;
    case 'InnerBull': return 50;
    case 'OuterBull': return 25;
    case 'Miss': return 0;
  }
}

export function makeDartScore(section: DartSection): DartScore {
  return { section, points: calcDartPoints(section) };
}

/** Check whether a dart section is a "double" (Double N or Inner Bull) */
export function isDouble(section: DartSection): boolean {
  return section.type === 'Double' || section.type === 'InnerBull';
}

// ─── Score Validation ─────────────────────────────────────────────────────────

/**
 * Returns true if the given 3-dart total is an impossible score in darts.
 * Values > 180 or in the set of known impossible scores are invalid.
 */
export function isImpossible3DartScore(score: number): boolean {
  if (score < 0 || score > 180) return true;
  return IMPOSSIBLE_3_DART_SCORES.has(score);
}

/**
 * Returns true if the given GameType starting score is a valid number.
 */
export function isValidStartingScore(gameType: GameType): boolean {
  if (gameType === 'CountUp') return true;
  return [301, 501, 701, 1001].includes(gameType);
}

// ─── Bust Detection ───────────────────────────────────────────────────────────

/**
 * Determines if a scoring attempt results in a Bust.
 *
 * Rules:
 * - StraightOut: Bust if remaining < 0 (went below zero)
 * - DoubleOut:   Bust if remaining < 0, OR remaining === 1 (can't finish on a double from 1),
 *                OR remaining === 0 but the final dart was NOT a double
 *
 * @param remainingBefore  Player's score BEFORE this turn
 * @param pointsScored     Total points scored this turn
 * @param outMode          StraightOut or DoubleOut
 * @param lastDart         The last dart thrown (used for DoubleOut check)
 * @returns true if this turn is a Bust
 */
export function isBust(
  remainingBefore: number,
  pointsScored: number,
  outMode: OutMode,
  lastDart?: DartSection,
): boolean {
  const remaining = remainingBefore - pointsScored;

  if (remaining < 0) return true;

  if (outMode === 'DoubleOut') {
    if (remaining === 1) return true; // Can't checkout from 1 with a double
    if (remaining === 0 && lastDart && !isDouble(lastDart)) return true;
  }

  return false;
}

/**
 * Variant for Fast Numpad (no per-dart tracking).
 * When remaining would be 0 and out mode is DoubleOut, caller must
 * separately confirm whether it ended on a double (via UI dialog).
 * This function only handles the arithmetic bust cases.
 */
export function isArithmeticBust(
  remainingBefore: number,
  pointsScored: number,
  outMode: OutMode,
): boolean {
  const remaining = remainingBefore - pointsScored;
  if (remaining < 0) return true;
  if (outMode === 'DoubleOut' && remaining === 1) return true;
  return false;
}

// ─── Checkout / Win Detection ─────────────────────────────────────────────────

/**
 * Returns true if the current turn results in a win (remaining score = 0, not a bust).
 */
export function isCheckout(
  remainingBefore: number,
  pointsScored: number,
  outMode: OutMode,
  lastDart?: DartSection,
): boolean {
  const remaining = remainingBefore - pointsScored;
  if (remaining !== 0) return false;
  if (outMode === 'DoubleOut') {
    if (!lastDart) return false; // Numpad mode: needs external confirmation
    return isDouble(lastDart);
  }
  return true; // StraightOut: reaching 0 is always a win
}

// ─── Leg/Set Transition Logic ─────────────────────────────────────────────────

/**
 * Given leg win counts and the required legs to win a set,
 * returns the winner's playerId or null if no winner yet.
 */
export function getLegSetWinner(
  legWins: Record<string, number>,
  legsToWin: number,
): string | null {
  for (const [playerId, wins] of Object.entries(legWins)) {
    if (wins >= legsToWin) return playerId;
  }
  return null;
}

/**
 * Given set win counts and the required sets to win the match,
 * returns the winner's playerId or null if no winner yet.
 */
export function getMatchWinner(
  setWins: Record<string, number>,
  setsToWin: number,
): string | null {
  for (const [playerId, wins] of Object.entries(setWins)) {
    if (wins >= setsToWin) return playerId;
  }
  return null;
}

// ─── Bull-up / Throw Order Logic ──────────────────────────────────────────────

/**
 * Determines which player goes first in the NEXT Leg.
 * Rule: The loser of the previous leg throws first in the next leg.
 * If it's the first leg, use the bull-up winner.
 *
 * @param previousLegWinnerId  Winner of the previous Leg (or null for first Leg)
 * @param playerIds            Array of all player IDs in order
 * @param bullUpWinnerId       The player who won the bull-up (first-throw in Match)
 */
export function getNextLegFirstThrower(
  previousLegWinnerId: string | null,
  playerIds: string[],
  bullUpWinnerId: string,
): string {
  if (previousLegWinnerId === null) {
    // First Leg of the match — use bull-up result
    return bullUpWinnerId;
  }
  // Loser of previous leg throws first — for 2-player this is always the other player
  const loser = playerIds.find((id) => id !== previousLegWinnerId);
  return loser ?? bullUpWinnerId;
}

/**
 * Simple bull-up simulation: randomly picks a player to go first.
 * The UI can also let the user manually choose.
 */
export function simulateBullUp(playerIds: string[]): string {
  const idx = Math.floor(Math.random() * playerIds.length);
  return playerIds[idx];
}

// ─── Turn Sequence Helper ─────────────────────────────────────────────────────

/**
 * Given the current active player index and the total number of players,
 * returns the next active player index (wraps around).
 */
export function nextPlayerIndex(currentIndex: number, totalPlayers: number): number {
  return (currentIndex + 1) % totalPlayers;
}
