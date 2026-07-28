import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type {
  Match,
  MatchSettings,
  GameSet,
  Leg,
  Turn,
  DartSection,
  Player,
} from '../types/game';
import {
  makeDartScore,
  isBust,
  isCheckout,
  isArithmeticBust,
  getLegSetWinner,
  getMatchWinner,
  getNextLegFirstThrower,
  simulateBullUp,
  nextPlayerIndex,
} from '../engine/gameEngine';
import { simulateBotTurn } from '../engine/aiEngine';
import type { RandomSource } from '../engine/aiEngine';
import { UndoHistoryStack } from '../engine/undoHistory';

// ─── State shape ──────────────────────────────────────────────────────────────

interface GameState {
  match: Match | null;
  /** Index of the active player within match.settings.players */
  activePlayerIndex: number;
  /** Darts thrown so far in the current turn (0-2 darts) */
  currentTurnDarts: Array<{ section: DartSection; points: number }>;
  /** Pending numpad input (string, e.g. "60") before confirmed */
  numpadInput: string;
  /** Flag: UI must show double-out confirmation dialog */
  awaitingDoubleOutConfirmation: boolean;
  /** Pending total score that triggered the double-out dialog */
  pendingNumpadScore: number | null;
  /** History stack (not persisted across app restarts — ephemeral) */
  _history: UndoHistoryStack;

  // ── Actions ──────────────────────────────────────────────────────────────
  /** Initialise and start a new match from settings */
  startMatch: (settings: MatchSettings) => void;
  /** Complete the bull-up phase and set the first thrower */
  resolveBullUp: (winnerId?: string) => void;
  /** Record a single dart thrown via the visual dartboard */
  throwDart: (section: DartSection) => void;
  /** Confirm the current turn (called automatically after 3rd dart, or manually) */
  confirmTurn: () => void;
  /** Numpad: set the raw input string */
  setNumpadInput: (value: string) => void;
  /** Numpad: submit the typed score */
  submitNumpadScore: () => void;
  /** Numpad double-out dialog response */
  resolveDoubleOutConfirmation: (wasDouble: boolean) => void;
  /** Simulate and commit one complete AI visit for the active bot. */
  playBotTurn: (rng?: RandomSource) => void;
  /** Undo the last recorded action */
  undo: () => void;
  /** Redo the last undone action */
  redo: () => void;
  /** Reset / clear everything */
  reset: () => void;
}

// ─── Helper: initialise a fresh Match ────────────────────────────────────────

function createFreshMatch(settings: MatchSettings): Match {
  const playerIds = settings.players.map((p) => p.id);

  const legWins: Record<string, number> = {};
  const setWins: Record<string, number> = {};
  playerIds.forEach((id) => {
    legWins[id] = 0;
    setWins[id] = 0;
  });

  const startingScore =
    settings.gameType === 'CountUp' ? 0 : (settings.gameType as number);

  const remainingScores: Record<string, number> = {};
  playerIds.forEach((id) => {
    remainingScores[id] = startingScore;
  });

  const firstLeg: Leg = {
    legNumber: 1,
    startingScore,
    remainingScores,
    turns: [],
    winnerId: null,
    status: 'Ongoing',
    firstThrowPlayerId: '',   // Set after bull-up resolves
  };

  const firstSet: GameSet = {
    setNumber: 1,
    legs: [firstLeg],
    legWins: { ...legWins },
    legsToWin: settings.legsToWinSet,
    winnerId: null,
    status: 'Ongoing',
  };

  return {
    id: nanoid(),
    settings,
    sets: [firstSet],
    setWins,
    winnerId: null,
    status: 'BullUp',
    firstThrowPlayerId: null,
    createdAt: Date.now(),
    finishedAt: null,
  };
}

// ─── Helper: current leg / set getters ───────────────────────────────────────

function currentSet(match: Match): GameSet {
  return match.sets[match.sets.length - 1];
}

function currentLeg(match: Match): Leg {
  const set = currentSet(match);
  return set.legs[set.legs.length - 1];
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useGameStore = create<GameState>((set, get) => ({
  match: null,
  activePlayerIndex: 0,
  currentTurnDarts: [],
  numpadInput: '',
  awaitingDoubleOutConfirmation: false,
  pendingNumpadScore: null,
  _history: new UndoHistoryStack(),

  // ── startMatch ─────────────────────────────────────────────────────────────
  startMatch: (settings) => {
    const match = createFreshMatch(settings);
    get()._history.clear();
    set({
      match,
      activePlayerIndex: 0,
      currentTurnDarts: [],
      numpadInput: '',
      awaitingDoubleOutConfirmation: false,
      pendingNumpadScore: null,
    });
  },

  // ── resolveBullUp ──────────────────────────────────────────────────────────
  resolveBullUp: (winnerId) => {
    const { match } = get();
    if (!match || match.status !== 'BullUp') return;

    const playerIds = match.settings.players.map((p) => p.id);
    const bullUpWinnerId = winnerId ?? simulateBullUp(playerIds);

    const leg = currentLeg(match);
    leg.firstThrowPlayerId = bullUpWinnerId;

    const firstPlayerIndex = match.settings.players.findIndex(
      (p) => p.id === bullUpWinnerId,
    );

    set({
      match: {
        ...match,
        status: 'Ongoing',
        firstThrowPlayerId: bullUpWinnerId,
      },
      activePlayerIndex: firstPlayerIndex >= 0 ? firstPlayerIndex : 0,
    });
  },

  // ── throwDart ──────────────────────────────────────────────────────────────
  throwDart: (section) => {
    const { match, currentTurnDarts } = get();
    if (!match || match.status !== 'Ongoing') return;
    if (match.settings.players[get().activePlayerIndex]?.isBot) return;
    if (currentTurnDarts.length >= 3) return;

    const dart = makeDartScore(section);
    const newDarts = [...currentTurnDarts, { section, points: dart.points }];

    if (newDarts.length === 3) {
      // Auto-confirm after 3rd dart
      set({ currentTurnDarts: newDarts });
      get().confirmTurn();
    } else {
      set({ currentTurnDarts: newDarts });
    }
  },

  // ── confirmTurn ────────────────────────────────────────────────────────────
  confirmTurn: () => {
    const { match, activePlayerIndex, currentTurnDarts } = get();
    if (!match || match.status !== 'Ongoing') return;

    const player = match.settings.players[activePlayerIndex];
    const playerId = player.id;
    const leg = currentLeg(match);
    const remainingBefore = leg.remainingScores[playerId];
    const totalPoints = currentTurnDarts.reduce((s, d) => s + d.points, 0);
    const lastDart = currentTurnDarts[currentTurnDarts.length - 1]?.section;

    const bust = isBust(remainingBefore, totalPoints, match.settings.outMode, lastDart);
    const checkout = !bust && isCheckout(remainingBefore, totalPoints, match.settings.outMode, lastDart);

    // Save snapshot before mutation
    get()._history.push(match, `${player.name} scored ${totalPoints}`);

    const scoreAfter = bust ? remainingBefore : remainingBefore - totalPoints;

    const turn: Turn = {
      playerId,
      darts: currentTurnDarts.map((d) => ({ section: d.section, points: d.points })),
      totalPoints: bust ? 0 : totalPoints,
      isBust: bust,
      scoreBeforeTurn: remainingBefore,
      scoreAfterTurn: scoreAfter,
    };

    // Deep-clone match for mutation
    const newMatch: Match = JSON.parse(JSON.stringify(match));
    const newLeg = currentLeg(newMatch);
    newLeg.turns.push(turn);
    newLeg.remainingScores[playerId] = scoreAfter;

    let newActiveIdx = nextPlayerIndex(
      activePlayerIndex,
      match.settings.players.length,
    );

    // ── Leg finished? ────────────────────────────────────────────────────────
    if (checkout) {
      newLeg.winnerId = playerId;
      newLeg.status = 'Finished';

      const newSet = currentSet(newMatch);
      newSet.legWins[playerId] = (newSet.legWins[playerId] ?? 0) + 1;

      const setWinner = getLegSetWinner(newSet.legWins, newSet.legsToWin);

      if (setWinner) {
        // ── Set finished ────────────────────────────────────────────────────
        newSet.winnerId = setWinner;
        newSet.status = 'Finished';
        newMatch.setWins[setWinner] = (newMatch.setWins[setWinner] ?? 0) + 1;

        const matchWinner = getMatchWinner(newMatch.setWins, newMatch.settings.setsToWinMatch);

        if (matchWinner) {
          // ── Match finished ────────────────────────────────────────────────
          newMatch.winnerId = matchWinner;
          newMatch.status = 'Finished';
          newMatch.finishedAt = Date.now();
          newActiveIdx = activePlayerIndex; // Freeze
        } else {
          // Start a new Set
          _appendNewSet(newMatch, playerId);
          newActiveIdx = _firstIndexForNewLeg(newMatch, playerId);
        }
      } else {
        // Start a new Leg within the same Set
        _appendNewLeg(newMatch, playerId);
        newActiveIdx = _firstIndexForNewLeg(newMatch, playerId);
      }
    }

    set({
      match: newMatch,
      activePlayerIndex: newActiveIdx,
      currentTurnDarts: [],
      numpadInput: '',
    });
  },

  // ── setNumpadInput ─────────────────────────────────────────────────────────
  setNumpadInput: (value) => {
    set({ numpadInput: value });
  },

  // ── submitNumpadScore ──────────────────────────────────────────────────────
  submitNumpadScore: () => {
    const { match, activePlayerIndex, numpadInput } = get();
    if (!match || match.status !== 'Ongoing') return;
    if (match.settings.players[activePlayerIndex]?.isBot) return;

    const score = parseInt(numpadInput, 10);
    if (isNaN(score) || score < 0 || score > 180) {
      set({ numpadInput: '' });
      return;
    }

    const playerId = match.settings.players[activePlayerIndex].id;
    const leg = currentLeg(match);
    const remainingBefore = leg.remainingScores[playerId];

    // Arithmetic bust (over, or remaining=1 in DoubleOut)
    if (isArithmeticBust(remainingBefore, score, match.settings.outMode)) {
      // Treat as bust immediately
      _commitNumpadTurn(get, set, score, false);
      return;
    }

    // Would finish the leg (remaining = 0)
    if (remainingBefore - score === 0 && match.settings.outMode === 'DoubleOut') {
      // Must confirm double-out via dialog
      set({
        awaitingDoubleOutConfirmation: true,
        pendingNumpadScore: score,
        numpadInput: '',
      });
      return;
    }

    _commitNumpadTurn(get, set, score, false);
  },

  // ── resolveDoubleOutConfirmation ───────────────────────────────────────────
  resolveDoubleOutConfirmation: (wasDouble) => {
    const { pendingNumpadScore } = get();
    if (pendingNumpadScore === null) return;
    set({
      awaitingDoubleOutConfirmation: false,
      pendingNumpadScore: null,
    });
    _commitNumpadTurn(get, set, pendingNumpadScore, !wasDouble);
  },

  // ── playBotTurn ───────────────────────────────────────────────────────────
  playBotTurn: (rng = Math.random) => {
    const { match, activePlayerIndex } = get();
    if (!match || match.status !== 'Ongoing') return;

    const player = match.settings.players[activePlayerIndex];
    if (!player?.isBot || !player.botProfile) return;

    const leg = currentLeg(match);
    const remaining = leg.remainingScores[player.id];
    const darts = simulateBotTurn(
      player.botProfile,
      remaining,
      match.settings.outMode,
      rng,
    );
    if (darts.length === 0) return;

    set({
      currentTurnDarts: darts.map((dart) => ({
        section: dart.section,
        points: dart.points,
      })),
    });
    get().confirmTurn();
  },

  // ── undo ───────────────────────────────────────────────────────────────────
  undo: () => {
    const { match, _history } = get();
    if (!match) return;
    const snapshot = _history.undo(match);
    if (!snapshot) return;
    const playerIds = snapshot.match.settings.players.map((p) => p.id);
    const leg = currentLeg(snapshot.match);
    const activeId = leg.firstThrowPlayerId || playerIds[0];
    const idx = snapshot.match.settings.players.findIndex((p) => p.id === activeId);
    set({
      match: snapshot.match,
      activePlayerIndex: idx >= 0 ? idx : 0,
      currentTurnDarts: [],
      numpadInput: '',
      awaitingDoubleOutConfirmation: false,
      pendingNumpadScore: null,
    });
  },

  // ── redo ───────────────────────────────────────────────────────────────────
  redo: () => {
    const { match, _history } = get();
    if (!match) return;
    const snapshot = _history.redo(match);
    if (!snapshot) return;
    const playerIds = snapshot.match.settings.players.map((p) => p.id);
    const leg = currentLeg(snapshot.match);
    const activeId = leg.firstThrowPlayerId || playerIds[0];
    const idx = snapshot.match.settings.players.findIndex((p) => p.id === activeId);
    set({
      match: snapshot.match,
      activePlayerIndex: idx >= 0 ? idx : 0,
      currentTurnDarts: [],
      numpadInput: '',
    });
  },

  // ── reset ──────────────────────────────────────────────────────────────────
  reset: () => {
    get()._history.clear();
    set({
      match: null,
      activePlayerIndex: 0,
      currentTurnDarts: [],
      numpadInput: '',
      awaitingDoubleOutConfirmation: false,
      pendingNumpadScore: null,
    });
  },
}));

// ─── Private helpers ──────────────────────────────────────────────────────────

function _appendNewLeg(match: Match, previousLegWinnerId: string): void {
  const set = currentSet(match);
  const playerIds = match.settings.players.map((p) => p.id);
  const firstThrowerId = getNextLegFirstThrower(
    previousLegWinnerId,
    playerIds,
    match.firstThrowPlayerId ?? playerIds[0],
  );

  const startingScore =
    match.settings.gameType === 'CountUp'
      ? 0
      : (match.settings.gameType as number);

  const remainingScores: Record<string, number> = {};
  playerIds.forEach((id) => {
    remainingScores[id] = startingScore;
  });

  const newLeg: Leg = {
    legNumber: set.legs.length + 1,
    startingScore,
    remainingScores,
    turns: [],
    winnerId: null,
    status: 'Ongoing',
    firstThrowPlayerId: firstThrowerId,
  };

  set.legs.push(newLeg);
}

function _appendNewSet(match: Match, previousLegWinnerId: string): void {
  const playerIds = match.settings.players.map((p) => p.id);
  const legWins: Record<string, number> = {};
  playerIds.forEach((id) => (legWins[id] = 0));

  const newSet: GameSet = {
    setNumber: match.sets.length + 1,
    legs: [],
    legWins,
    legsToWin: match.settings.legsToWinSet,
    winnerId: null,
    status: 'Ongoing',
  };

  match.sets.push(newSet);
  _appendNewLeg(match, previousLegWinnerId);
}

function _firstIndexForNewLeg(match: Match, _previousLegWinnerId: string): number {
  const leg = currentLeg(match);
  const idx = match.settings.players.findIndex(
    (p) => p.id === leg.firstThrowPlayerId,
  );
  return idx >= 0 ? idx : 0;
}

type GetFn = () => GameState;
type SetFn = (partial: Partial<GameState>) => void;

function _commitNumpadTurn(get: GetFn, set: SetFn, score: number, forceBust: boolean): void {
  const { match, activePlayerIndex } = get();
  if (!match) return;

  const player = match.settings.players[activePlayerIndex];
  const playerId = player.id;
  const leg = currentLeg(match);
  const remainingBefore = leg.remainingScores[playerId];

  const bust = forceBust || isArithmeticBust(remainingBefore, score, match.settings.outMode);
  const remaining = bust ? remainingBefore : remainingBefore - score;
  const checkout = !bust && remaining === 0;

  get()._history.push(match, `${player.name} scored ${score} (numpad)`);

  const turn: Turn = {
    playerId,
    darts: [],
    totalPoints: bust ? 0 : score,
    isBust: bust,
    doubleOutConfirmed: checkout && match.settings.outMode === 'DoubleOut' ? !forceBust : undefined,
    scoreBeforeTurn: remainingBefore,
    scoreAfterTurn: remaining,
  };

  const newMatch: Match = JSON.parse(JSON.stringify(match));
  const newLeg = currentLeg(newMatch);
  newLeg.turns.push(turn);
  newLeg.remainingScores[playerId] = remaining;

  let newActiveIdx = nextPlayerIndex(activePlayerIndex, match.settings.players.length);

  if (checkout) {
    newLeg.winnerId = playerId;
    newLeg.status = 'Finished';

    const newSet = currentSet(newMatch);
    newSet.legWins[playerId] = (newSet.legWins[playerId] ?? 0) + 1;

    const setWinner = getLegSetWinner(newSet.legWins, newSet.legsToWin);
    if (setWinner) {
      newSet.winnerId = setWinner;
      newSet.status = 'Finished';
      newMatch.setWins[setWinner] = (newMatch.setWins[setWinner] ?? 0) + 1;

      const matchWinner = getMatchWinner(newMatch.setWins, newMatch.settings.setsToWinMatch);
      if (matchWinner) {
        newMatch.winnerId = matchWinner;
        newMatch.status = 'Finished';
        newMatch.finishedAt = Date.now();
        newActiveIdx = activePlayerIndex;
      } else {
        _appendNewSet(newMatch, playerId);
        newActiveIdx = _firstIndexForNewLeg(newMatch, playerId);
      }
    } else {
      _appendNewLeg(newMatch, playerId);
      newActiveIdx = _firstIndexForNewLeg(newMatch, playerId);
    }
  }

  set({
    match: newMatch,
    activePlayerIndex: newActiveIdx,
    currentTurnDarts: [],
    numpadInput: '',
  });
}

// ─── Derived selectors ────────────────────────────────────────────────────────

export const selectCanUndo = (s: GameState) => s._history.canUndo();
export const selectCanRedo = (s: GameState) => s._history.canRedo();
export const selectActivePlayer = (s: GameState): Player | null =>
  s.match?.settings.players[s.activePlayerIndex] ?? null;
export const selectCurrentRemainingScore = (s: GameState): number | null => {
  if (!s.match) return null;
  const playerId = s.match.settings.players[s.activePlayerIndex]?.id;
  if (!playerId) return null;
  const leg = currentLeg(s.match);
  return leg.remainingScores[playerId] ?? null;
};
