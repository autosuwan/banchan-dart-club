import type { Match } from '../types/game';
import { IconTrophy, IconTarget } from './Icons';

interface GameOverScreenProps {
  match: Match;
  onNewMatch: () => void;
}

export default function GameOverScreen({ match, onNewMatch }: GameOverScreenProps) {
  const winner  = match.settings.players.find((p) => p.id === match.winnerId);
  const allTurns = match.sets.flatMap((s) => s.legs.flatMap((l) => l.turns));

  const stats = match.settings.players.map((p) => {
    const turns      = allTurns.filter((t) => t.playerId === p.id);
    const valid      = turns.filter((t) => !t.isBust);
    const total      = valid.reduce((s, t) => s + t.totalPoints, 0);
    const avg        = valid.length > 0 ? (total / valid.length).toFixed(1) : '—';
    const best       = valid.length > 0 ? Math.max(...valid.map((t) => t.totalPoints)) : 0;
    const busts      = turns.filter((t) => t.isBust).length;
    const setWins    = match.setWins[p.id] ?? 0;
    const oneEighties = valid.filter((t) => t.totalPoints === 180).length;
    const highCheckout = valid.reduce((highest, turn) => {
      const isHighCheckout = turn.scoreAfterTurn === 0 && turn.scoreBeforeTurn >= 101;
      return isHighCheckout ? Math.max(highest, turn.scoreBeforeTurn) : highest;
    }, 0);

    return { player: p, avg, best, busts, setWins, oneEighties, highCheckout };
  });

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 sm:p-8 lg:p-12">

      {/* ── Main Framed Standalone Card ── */}
      <div
        className="w-full max-w-6xl p-10 sm:p-12 lg:p-14 rounded-3xl shadow-2xl flex flex-col items-center gap-10 text-center transition-smooth"
        style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        {/* Icon + title */}
        <div className="flex flex-col items-center">
          <div className="w-24 h-24 rounded-3xl flex items-center justify-center bg-primary/15 border-2 border-primary mb-6 shadow-xl">
            <IconTrophy
              size={56}
              className="text-primary"
              strokeWidth={1.5}
            />
          </div>
          <h2 className="font-display text-7xl sm:text-8xl tracking-widest text-primary leading-none">
            GAME SHOT!
          </h2>
          <div className="flex items-center justify-center gap-4 mt-6 px-8 py-3.5 rounded-2xl bg-primary-soft border border-primary/50 shadow-md">
            <div className="w-8 h-8 rounded-full border-2 border-primary flex items-center justify-center bg-primary text-black font-bold">
              ★
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-white tracking-wide">{winner?.name}</p>
            <span className="text-base sm:text-lg font-bold text-primary uppercase tracking-wider">
              เป็นผู้ชนะแมตช์นี้!
            </span>
          </div>
        </div>

        {/* Stats Table Card */}
        <div
          className="w-full rounded-2xl overflow-hidden shadow-xl"
          style={{ border: '1px solid var(--color-border)', background: 'var(--color-surface-raised)' }}
        >
          <div
            className="px-8 py-4 text-sm sm:text-base font-bold uppercase tracking-widest text-muted flex items-center justify-between"
            style={{ borderBottom: '1px solid var(--color-border)', background: 'var(--color-surface-muted)' }}
          >
            <span>สถิติการแข่งขันแมตช์นี้</span>
            <span className="font-mono text-primary">
              {match.settings.gameType} · {match.settings.outMode === 'DoubleOut' ? 'Double Out' : 'Straight Out'}
            </span>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
            {stats.map(({ player, avg, best, busts, setWins, oneEighties, highCheckout }) => {
              const isWinner = player.id === match.winnerId;
              return (
                <div
                  key={player.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between px-8 py-6 gap-6 transition-smooth"
                  style={{
                    background: isWinner ? 'color-mix(in srgb, var(--color-primary) 5%, transparent)' : 'transparent',
                    borderLeft: isWinner ? '6px solid var(--color-primary)' : '6px solid transparent',
                  }}
                >
                  {/* Player name */}
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center border-2 font-bold"
                      style={{
                        borderColor: isWinner ? 'var(--color-primary)' : 'var(--color-border)',
                        color: isWinner ? 'var(--color-primary)' : 'var(--color-muted)',
                        background: 'var(--color-surface-muted)',
                      }}
                    >
                      <IconTarget size={20} />
                    </div>
                    <div className="text-left">
                      <div className="flex items-center gap-3">
                        <p
                          className="text-xl sm:text-2xl font-bold truncate"
                          style={{ color: isWinner ? 'var(--color-primary)' : 'white' }}
                        >
                          {player.name}
                        </p>
                        {isWinner && (
                          <span className="text-xs px-3 py-1 rounded-full font-bold uppercase tracking-widest bg-primary-strong text-black">
                            WINNER
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-muted mt-0.5 uppercase tracking-wider">
                        {player.isBot ? 'AI Bot Player' : 'Human Player'}
                      </p>
                    </div>
                  </div>

                  {/* Stats chips */}
                  <div className="grid w-full grid-cols-3 gap-x-6 gap-y-4 sm:w-auto lg:grid-cols-6 lg:gap-x-8">
                    <Chip label="3-Dart Avg" value={avg} />
                    <Chip label="Best Turn" value={String(best)} />
                    <Chip label="180s" value={String(oneEighties)} tone={oneEighties > 0 ? 'primary' : 'default'} />
                    <Chip
                      label="High Close 101+"
                      value={highCheckout > 0 ? String(highCheckout) : '—'}
                      tone={highCheckout > 0 ? 'secondary' : 'default'}
                    />
                    <Chip label="Busts" value={String(busts)} tone={busts > 0 ? 'danger' : 'default'} />
                    <Chip label="Sets Won" value={String(setWins)} tone="primary" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-5 pt-4">
          <button
            onClick={onNewMatch}
            className="flex items-center justify-center gap-3.5 px-14 py-5 rounded-2xl font-display text-3xl sm:text-4xl tracking-widest text-black transition-smooth active:scale-95 shadow-2xl hover:brightness-110"
            style={{ background: 'var(--color-primary-strong)' }}
          >
            <IconTarget size={28} />
            <span>เริ่มแมตช์ใหม่ (NEW MATCH)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function Chip({
  label, value, tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'primary' | 'secondary' | 'danger';
}) {
  const colorByTone = {
    default: 'var(--color-text-soft)',
    primary: 'var(--color-primary)',
    secondary: 'var(--color-secondary)',
    danger: 'var(--color-danger)',
  };

  return (
    <div className="flex min-w-[5rem] flex-col items-center gap-1">
      <span className="whitespace-nowrap text-xs uppercase tracking-wider font-bold text-muted">{label}</span>
      <span
        className="text-2xl sm:text-3xl font-mono font-bold"
        style={{ color: colorByTone[tone] }}
      >
        {value}
      </span>
    </div>
  );
}
