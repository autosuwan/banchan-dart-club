import type { Match, MatchSnapshot } from '../types/game';

const MAX_HISTORY = 50;

/**
 * Full-State Snapshot History Stack for Undo/Redo.
 *
 * Pattern: Every time the match state changes (dart scored, leg finished, etc.),
 * a deep clone of the current Match is pushed onto the past stack.
 * Undo pops from past → restores it → pushes current to future (for redo).
 * Redo pops from future → restores it → pushes current to past.
 *
 * This approach makes Undo/Redo trivially correct across all boundaries
 * (within a turn, across a Leg/Set, etc.) because we store the whole state.
 */
export class UndoHistoryStack {
  private past: MatchSnapshot[] = [];
  private future: MatchSnapshot[] = [];

  /** Deep-clone helper */
  private clone(match: Match): Match {
    return JSON.parse(JSON.stringify(match));
  }

  /**
   * Push the current match state onto the past stack before applying a change.
   * Clears the future stack (redo history) because a new branch has been created.
   */
  push(current: Match, label: string): void {
    const snapshot: MatchSnapshot = {
      match: this.clone(current),
      timestamp: Date.now(),
      label,
    };
    this.past.push(snapshot);
    if (this.past.length > MAX_HISTORY) {
      this.past.shift(); // Keep history bounded
    }
    this.future = []; // New action clears redo stack
  }

  /**
   * Undo: restore the previous state, pushing the current state onto future.
   * @param current The current (live) match to save as a redo point
   * @returns The restored snapshot, or null if no history available
   */
  undo(current: Match): MatchSnapshot | null {
    const snapshot = this.past.pop();
    if (!snapshot) return null;

    this.future.push({
      match: this.clone(current),
      timestamp: Date.now(),
      label: 'Redo point',
    });

    return snapshot;
  }

  /**
   * Redo: restore the next future state.
   * @param current The current (live) match to save as an undo point
   * @returns The restored snapshot, or null if no future available
   */
  redo(current: Match): MatchSnapshot | null {
    const snapshot = this.future.pop();
    if (!snapshot) return null;

    this.past.push({
      match: this.clone(current),
      timestamp: Date.now(),
      label: 'Undo point (redo)',
    });

    return snapshot;
  }

  /** Returns true if there is at least one undo step available */
  canUndo(): boolean {
    return this.past.length > 0;
  }

  /** Returns true if there is at least one redo step available */
  canRedo(): boolean {
    return this.future.length > 0;
  }

  /** Get the label of the most recent undoable action */
  lastActionLabel(): string | null {
    return this.past[this.past.length - 1]?.label ?? null;
  }

  /** Clear all history (e.g., when starting a new match) */
  clear(): void {
    this.past = [];
    this.future = [];
  }

  /** Number of steps in undo history */
  get undoCount(): number {
    return this.past.length;
  }
}
