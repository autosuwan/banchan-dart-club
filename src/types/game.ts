// ─── Enums ───────────────────────────────────────────────────────────────────

export type GameType = 301 | 501 | 701 | 1001 | 'CountUp';
export type OutMode = 'StraightOut' | 'DoubleOut';
export type AIDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Pro';
export type GameMode = 'VsComputer' | 'PassAndPlay';
export type DartSection =
  | { type: 'Single'; value: number }
  | { type: 'Double'; value: number }
  | { type: 'Triple'; value: number }
  | { type: 'InnerBull' }   // Bullseye = 50
  | { type: 'OuterBull' }   // Bull    = 25
  | { type: 'Miss' };

// ─── DartScore ───────────────────────────────────────────────────────────────

/** Score for a single dart throw */
export interface DartScore {
  section: DartSection;
  /** Calculated point value of this dart */
  points: number;
}

// ─── Turn ─────────────────────────────────────────────────────────────────────

/** A single player's turn (up to 3 darts) */
export interface Turn {
  playerId: string;
  darts: DartScore[];           // 0-3 darts
  totalPoints: number;          // Sum of darts scored this turn
  isBust: boolean;
  /** If Double Out mode: was this turn confirmed as ending with a double? */
  doubleOutConfirmed?: boolean;
  scoreBeforeTurn: number;      // Player score at start of this turn
  scoreAfterTurn: number;       // Player score after bust/valid scoring
}

// ─── Leg ──────────────────────────────────────────────────────────────────────

export type LegStatus = 'Ongoing' | 'Finished';

export interface Leg {
  legNumber: number;            // 1-indexed within the Set
  startingScore: number;        // Configured game score (e.g., 501)
  /** Current remaining scores, keyed by playerId */
  remainingScores: Record<string, number>;
  turns: Turn[];
  winnerId: string | null;
  status: LegStatus;
  /** Which player threw first in this Leg */
  firstThrowPlayerId: string;
}

// ─── Set ──────────────────────────────────────────────────────────────────────

export type SetStatus = 'Ongoing' | 'Finished';

export interface GameSet {
  setNumber: number;            // 1-indexed within the Match
  legs: Leg[];
  /** Leg wins count per player, keyed by playerId */
  legWins: Record<string, number>;
  legsToWin: number;            // Legs needed to claim this Set
  winnerId: string | null;
  status: SetStatus;
}

// ─── Player / AIBotProfile ────────────────────────────────────────────────────

export interface Player {
  id: string;
  name: string;
  avatarEmoji: string;          // e.g. "🎯"
  isBot: boolean;
  botProfile?: AIBotProfile;
}

export interface AIBotProfile {
  difficulty: AIDifficulty;
  /** Intended three-dart average range used to tune the distribution. */
  pprMin: number;
  pprMax: number;
  /** Relative probabilities for the result of each normal scoring dart. */
  dartWeights: AIDartWeights;
  /** Rare visit where the bot strongly over-performs its normal level. */
  hotVisitChance: number;
  /** Rare visit where the bot strongly under-performs its normal level. */
  coldVisitChance: number;
  /** Chance of completing a checkout during one visit, grouped by score. */
  checkoutChances: AICheckoutChances;
}

export interface AIDartWeights {
  miss: number;
  lowSingle: number;
  highSingle: number;
  double: number;
  triple: number;
  bull: number;
}

export interface AICheckoutChances {
  upTo40: number;
  upTo100: number;
  upTo130: number;
  upTo170: number;
}

// ─── Match Settings ───────────────────────────────────────────────────────────

export interface MatchSettings {
  gameMode: GameMode;
  gameType: GameType;
  outMode: OutMode;
  legsToWinSet: number;         // e.g. 3 means best-of-5
  setsToWinMatch: number;       // e.g. 3 means first to win 3 sets
  players: Player[];
}

// ─── Match ────────────────────────────────────────────────────────────────────

export type MatchStatus = 'Setup' | 'BullUp' | 'Ongoing' | 'Finished';

export interface Match {
  id: string;
  settings: MatchSettings;
  sets: GameSet[];
  /** Set wins count per player, keyed by playerId */
  setWins: Record<string, number>;
  winnerId: string | null;
  status: MatchStatus;
  /** Player who won bull-up and throws first in Match */
  firstThrowPlayerId: string | null;
  createdAt: number;            // Unix timestamp
  finishedAt: number | null;
}

// ─── History Snapshot (for Undo) ──────────────────────────────────────────────

/**
 * A complete serializable snapshot of the Match at a specific point in time.
 * Used by the Undo History Stack (Full-State Snapshot Pattern).
 */
export interface MatchSnapshot {
  match: Match;
  timestamp: number;
  label: string;                // Human-readable label e.g. "After Player1 scored 60"
}
