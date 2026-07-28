import type { Match, Player } from '../types/game';
import { IconTarget, IconDice } from './Icons';

interface BullUpScreenProps {
  match: Match;
  onResolve: (winnerId?: string) => void;
}

export default function BullUpScreen({ match, onResolve }: BullUpScreenProps) {
  const { players } = match.settings;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 sm:p-8 lg:p-12">

      {/* ── Main Framed Standalone Card ── */}
      <div
        className="w-full max-w-4xl p-10 sm:p-14 lg:p-16 rounded-3xl shadow-2xl flex flex-col items-center gap-12 text-center transition-smooth"
        style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        {/* Title */}
        <div className="flex flex-col items-center">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center bg-primary-soft border border-primary/40 mb-6 shadow-md">
            <IconTarget size={44} className="text-primary" strokeWidth={1.5} />
          </div>
          <h2 className="font-display text-6xl sm:text-7xl tracking-widest text-primary leading-none">
            BULL UP
          </h2>
          <p className="mt-3 text-lg sm:text-xl font-bold text-text-soft">
            ตัดสินสิทธิ์ผู้เริ่มเล่นก่อน — ใครปาเข้าใกล้กลางเป้า (Bullseye) สุดได้ปาก่อน
          </p>
        </div>

        {/* Player cards */}
        <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 w-full max-w-2xl">
          {players.map((player: Player, idx: number) => {
            const isP1 = idx === 0;
            const borderColor = isP1 ? 'var(--color-primary-strong)' : 'var(--color-secondary-strong)';
            const accentColor = isP1 ? 'var(--color-primary)' : 'var(--color-secondary)';

            return (
              <button
                key={player.id}
                onClick={() => onResolve(player.id)}
                className="flex-1 flex flex-col items-center gap-5 py-12 px-8 rounded-3xl border-2 transition-smooth active:scale-95 group shadow-xl hover:scale-[1.02]"
                style={{
                  borderColor,
                  background: 'var(--color-surface-raised)',
                }}
              >
                {/* Player icon */}
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center border-2 transition-smooth group-hover:scale-110 shadow-md"
                  style={{
                    borderColor,
                    color: accentColor,
                    background: 'var(--color-surface-muted)',
                  }}
                >
                  <IconTarget size={36} strokeWidth={1.5} />
                </div>
                <div>
                  <span className="text-2xl sm:text-3xl font-bold text-white block truncate max-w-[200px]">
                    {player.name}
                  </span>
                  <span
                    className="text-sm font-mono font-bold uppercase tracking-widest mt-1 inline-block px-3 py-1 rounded-lg bg-surface-muted border border-border"
                    style={{ color: accentColor }}
                  >
                    คลิกถ้าคนนี้ชนะ
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Random button */}
        <div className="flex flex-col items-center gap-4 w-full pt-4 border-t border-border">
          <button
            onClick={() => onResolve()}
            className="flex items-center gap-3 px-10 py-4 rounded-2xl border border-border bg-surface-raised text-text-soft text-lg font-bold transition-smooth hover:border-muted hover:text-white active:scale-95 shadow-lg"
          >
            <IconDice size={24} />
            <span>สุ่มผู้เริ่มเล่นก่อนอัตโนมัติ (Random)</span>
          </button>

          {/* Match info badge */}
          <div className="flex items-center gap-3 text-sm font-mono font-bold text-muted">
            <span>GAME {match.settings.gameType}</span>
            <span>·</span>
            <span>{match.settings.outMode === 'DoubleOut' ? 'Double Out' : 'Straight Out'}</span>
            <span>·</span>
            <span>{match.settings.legsToWinSet} Legs · {match.settings.setsToWinMatch} Sets</span>
          </div>
        </div>
      </div>
    </div>
  );
}
