import { useEffect, useRef, useState } from 'react';
import type { Match, Player, Turn } from '../types/game';
import Scoreboard from './Scoreboard';
import Numpad from './Numpad';
import { useGameStore } from '../store/gameStore';
import { IconTarget } from './Icons';
import BrandLogo from './BrandLogo';

const BOT_TURN_DELAY_MS = 700;

interface GameScreenProps {
  match: Match;
  activePlayerIndex: number;
  onReset: () => void;
}

function getCurrentLeg(match: Match) {
  const set = match.sets[match.sets.length - 1];
  return set.legs[set.legs.length - 1];
}

export default function GameScreen({ match, activePlayerIndex, onReset }: GameScreenProps) {
  const resolveDoubleOutConfirmation = useGameStore((s) => s.resolveDoubleOutConfirmation);
  const awaitingDoubleOutConfirmation = useGameStore((s) => s.awaitingDoubleOutConfirmation);
  const undo = useGameStore((s) => s.undo);
  const redo = useGameStore((s) => s.redo);
  const playBotTurn = useGameStore((s) => s.playBotTurn);
  const canUndo = useGameStore((s) => s._history.canUndo());
  const canRedo = useGameStore((s) => s._history.canRedo());

  const [showQuitModal, setShowQuitModal] = useState(false);
  const quitCancelRef = useRef<HTMLButtonElement>(null);
  const checkoutBustRef = useRef<HTMLButtonElement>(null);
  const dialogPanelRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const leg           = getCurrentLeg(match);
  const activePlayer: Player = match.settings.players[activePlayerIndex];
  const remaining     = leg.remainingScores[activePlayer.id] ?? 0;

  const handleNumpadSubmit = (score: number) => {
    useGameStore.getState().setNumpadInput(String(score));
    useGameStore.getState().submitNumpadScore();
  };

  const hasOpenModal = showQuitModal || awaitingDoubleOutConfirmation;
  const isBotTurn = activePlayer.isBot;

  useEffect(() => {
    if (!isBotTurn || hasOpenModal) return;

    const timerId = window.setTimeout(() => {
      playBotTurn();
    }, BOT_TURN_DELAY_MS);

    return () => window.clearTimeout(timerId);
  }, [
    activePlayer.id,
    hasOpenModal,
    isBotTurn,
    leg.legNumber,
    leg.turns.length,
    match.sets.length,
    playBotTurn,
  ]);

  // Focus the active dialog, close it with Escape, then restore prior focus.
  useEffect(() => {
    if (!hasOpenModal) return;
    returnFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const firstAction = showQuitModal ? quitCancelRef.current : checkoutBustRef.current;
    firstAction?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showQuitModal) {
          setShowQuitModal(false);
        } else {
          resolveDoubleOutConfirmation(false);
        }
        return;
      }

      if (e.key !== 'Tab') return;
      const focusable = dialogPanelRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      returnFocusRef.current?.focus();
    };
  }, [hasOpenModal, resolveDoubleOutConfirmation, showQuitModal]);

  // All turns this leg, newest first
  const allTurns = leg.turns
    .map((turn, turnIndex) => ({ turn, turnIndex }))
    .reverse();

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">

      {/* ── Top bar (Minimal & Clean) ── */}
      <header
        className="flex items-center justify-between px-[var(--space-screen)] py-2.5 shrink-0 bg-surface"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <BrandLogo className="h-14 w-auto max-w-[11rem]" />

        <button
          onClick={() => setShowQuitModal(true)}
          className="flex min-h-[var(--size-control)] items-center gap-2.5 px-[var(--space-control-x)] rounded-xl text-base font-bold transition-smooth bg-danger-soft hover:bg-danger-strong text-danger hover:text-white border border-danger-strong active:scale-95"
        >
          <IconTarget size={20} className="text-danger" />
          <span>จบเกม</span>
        </button>
      </header>

      {/* ── Main layout: Top (Scoreboard) / Bottom (Numpad + Score Log) ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* ── TOP SECTION: Scoreboard + Turn Indicator ── */}
        <div className="shrink-0 flex flex-col bg-background">
          <Scoreboard match={match} activePlayerIndex={activePlayerIndex} />

          {/* Turn indicator */}
          <div
            className="flex items-center gap-4 px-[var(--space-screen)] py-2.5"
            style={{
              borderTop: '1px solid var(--color-border)',
              borderBottom: '1px solid var(--color-border)',
              background: 'var(--color-surface)',
            }}
          >
            <div className="w-4 h-4 rounded-full shrink-0 animate-pulse" style={{ background: 'var(--color-primary)' }} />
            <span className="text-xl sm:text-2xl font-bold text-primary truncate">
              {activePlayer.name}
            </span>
            <span className="text-base sm:text-lg font-bold text-muted">
              {isBotTurn ? '— AI กำลังเล็งเป้า' : '— ใส่คะแนน 3 ลูก'}
            </span>
          </div>
        </div>

        {/* ── BOTTOM SECTION: Numpad (left 50%) + Score Log (right 50%) ── */}
        <div className="flex-1 flex overflow-hidden min-h-0">

          {/* Left area: Numpad (Spacious & centered) */}
          <div
            className="flex-1 flex items-center justify-center p-[var(--space-panel)] overflow-hidden min-h-0"
            style={{ borderRight: '1px solid var(--color-border)' }}
          >
            <Numpad
              onSubmit={handleNumpadSubmit}
              remainingScore={remaining}
              onUndo={undo}
              onRedo={redo}
              canUndo={canUndo}
              canRedo={canRedo}
              disabled={hasOpenModal || isBotTurn}
            />
          </div>

          {/* Right area: Score Log (Wider & high contrast for 22" 1080p display) */}
          <aside
            aria-label="ประวัติคะแนน"
            className="flex flex-col overflow-hidden w-[clamp(25rem,46vw,56rem)] shrink-0 bg-background"
          >
            <div
              className="px-[var(--space-panel)] py-3 text-base sm:text-lg font-bold uppercase tracking-widest text-text-soft shrink-0 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface)' }}
            >
              <span>ประวัติแต้ม · LEG {leg.legNumber}</span>
              <span className="px-2.5 py-0.5 rounded text-sm font-mono bg-surface-muted border border-border text-text-soft">
                {allTurns.length} ครั้ง
              </span>
            </div>
            <div className="flex-1 overflow-y-auto">
              {allTurns.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center gap-3">
                  <IconTarget size={40} className="text-border" />
                  <p className="text-base font-bold text-muted">ยังไม่มีการปาใน Leg นี้</p>
                  <p className="text-sm text-border">พิมพ์คะแนนแล้วกด Enter เพื่อเริ่มบันทึก</p>
                </div>
              ) : (
                <div className="flex flex-col divide-y" style={{ borderColor: 'var(--color-border)' }}>
                  {allTurns.map(({ turn, turnIndex }, i) => (
                    <ScoreLogRow
                      key={`${turn.playerId}-${turnIndex}`}
                      turn={turn}
                      players={match.settings.players}
                      isLatest={i === 0}
                    />
                  ))}
                </div>
              )}
            </div>
          </aside>

        </div>
      </div>

      {/* ── Quit / End Game Confirmation Modal ── */}
      {showQuitModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quit-dialog-title"
          aria-describedby="quit-dialog-description"
        >
          <div
            ref={dialogPanelRef}
            className="w-full max-w-lg mx-4 p-8 sm:p-10 rounded-3xl flex flex-col items-center gap-6 text-center shadow-2xl"
            style={{ background: 'var(--color-surface-raised)', border: '2px solid var(--color-danger-strong)' }}
          >
            <div className="w-16 h-16 rounded-full flex items-center justify-center bg-danger/15 border border-danger-strong text-danger">
              <IconTarget size={36} />
            </div>
            <div>
              <p id="quit-dialog-title" className="font-display text-4xl sm:text-5xl tracking-widest text-danger">
                ต้องการจบเกมใช่ไหม?
              </p>
              <p id="quit-dialog-description" className="text-base sm:text-lg font-bold text-text-soft mt-2">
                คะแนนและประวัติในแมตช์นี้จะถูกยกเลิกและกลับสู่เมนูหลัก
              </p>
            </div>
            <div className="flex gap-4 sm:gap-5 w-full mt-2">
              <button
                ref={quitCancelRef}
                onClick={() => setShowQuitModal(false)}
                className="flex-1 py-4 sm:py-5 rounded-2xl font-display text-2xl sm:text-3xl tracking-wider transition-smooth active:scale-95 border border-border bg-surface-muted text-text-soft hover:text-white hover:border-muted shadow-lg"
              >
                เล่นต่อ (ยกเลิก)
              </button>
              <button
                onClick={() => {
                  setShowQuitModal(false);
                  onReset();
                }}
                className="flex-1 py-4 sm:py-5 rounded-2xl font-display text-2xl sm:text-3xl tracking-wider transition-smooth active:scale-95 bg-danger-strong text-white hover:bg-danger-dark shadow-xl"
              >
                ยืนยันจบเกม
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Double Out Confirmation Modal ── */}
      {awaitingDoubleOutConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-dialog-title"
          aria-describedby="checkout-dialog-description"
        >
          <div
            ref={dialogPanelRef}
            className="w-full max-w-lg mx-4 p-10 rounded-3xl flex flex-col items-center gap-8 text-center shadow-2xl"
            style={{ background: 'var(--color-surface-raised)', border: '3px solid var(--color-primary-strong)' }}
          >
            <IconTarget size={56} className="text-primary" strokeWidth={1.25} />
            <div>
              <p id="checkout-dialog-title" className="font-display text-5xl tracking-widest text-primary">
                CHECKOUT?
              </p>
              <p id="checkout-dialog-description" className="text-xl font-bold text-text-soft mt-3">
                ปิดเกมด้วย Double หรือ Bullseye ใช่ไหม?
              </p>
            </div>
            <div className="flex gap-5 w-full">
              <button
                onClick={() => resolveDoubleOutConfirmation(true)}
                className="flex-1 py-5 rounded-2xl font-display text-3xl tracking-widest transition-smooth active:scale-95 shadow-xl"
                style={{ background: 'var(--color-primary-strong)', color: '#000' }}
              >
                ใช่ (GAME SHOT)
              </button>
              <button
                ref={checkoutBustRef}
                onClick={() => resolveDoubleOutConfirmation(false)}
                className="flex-1 py-5 rounded-2xl font-display text-3xl tracking-widest transition-smooth active:scale-95 shadow-xl"
                style={{ background: 'var(--color-danger-strong)', color: '#fff' }}
              >
                BUST (เกิน)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Score Log Row (Massive TV styling for 22" 1080p wall mount) ────────────────

function ScoreLogRow({
  turn, players, isLatest,
}: {
  turn: Turn;
  players: Player[];
  isLatest: boolean;
}) {
  const player = players.find((p) => p.id === turn.playerId);

  return (
    <div
      className="flex items-center gap-4 px-[var(--space-panel)] py-[var(--space-section)] transition-smooth"
      style={{
        background: isLatest
          ? 'color-mix(in srgb, var(--color-primary) 8%, transparent)'
          : 'transparent',
        borderLeft: isLatest ? '5px solid var(--color-primary)' : '5px solid transparent',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Colored dot per player index */}
      <div
        className="w-3.5 h-3.5 rounded-full shrink-0"
        style={{
          background: players.indexOf(player!) === 0
            ? 'var(--color-primary)'
            : 'var(--color-secondary)',
        }}
      />

      {/* Player name */}
      <div className="flex-1 min-w-0">
        <p className="text-base sm:text-lg font-bold truncate text-text-soft">
          {player?.name}
        </p>
      </div>

      {/* Turn score earned (+100 or BUST) */}
      <div className="text-right shrink-0 px-3">
        <span
          className="text-2xl sm:text-3xl font-bold font-mono tracking-tight"
          style={{ color: turn.isBust ? 'var(--color-danger)' : 'white' }}
        >
          {turn.isBust ? 'BUST' : `+${turn.totalPoints}`}
        </span>
      </div>

      {/* Remaining after turn */}
      <div className="text-right shrink-0 pl-4 border-l border-border min-w-[4.5rem]">
        <span
          className="font-display text-3xl sm:text-4xl tabular-nums leading-none"
          style={{ color: turn.isBust ? 'var(--color-muted)' : 'var(--color-primary)' }}
        >
          {turn.scoreAfterTurn}
        </span>
      </div>
    </div>
  );
}
