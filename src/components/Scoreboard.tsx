import type { Match, GameSet, Leg } from '../types/game';
import { getCheckoutSuggestion } from '../engine/checkoutHelper';

interface ScoreboardProps {
  match: Match;
  activePlayerIndex: number;
}

function currentSet(match: Match): GameSet {
  return match.sets[match.sets.length - 1];
}
function currentLeg(match: Match): Leg {
  const s = currentSet(match);
  return s.legs[s.legs.length - 1];
}

export default function Scoreboard({ match, activePlayerIndex }: ScoreboardProps) {
  const { players } = match.settings;
  const set = currentSet(match);
  const leg = currentLeg(match);

  return (
    <div className="w-full flex flex-col bg-transparent">

      {/* ── Match info strip ── */}
      <div
        className="flex items-center justify-between px-[var(--space-panel)] py-2 text-sm font-bold uppercase tracking-widest text-text-soft bg-surface"
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <span>Set {set.setNumber}</span>
        <span className="font-display text-base sm:text-lg text-primary">
          {match.settings.gameType} · {match.settings.outMode === 'DoubleOut' ? 'Double Out' : 'Straight Out'}
        </span>
        <span>Leg {leg.legNumber}</span>
      </div>

      {/* ── Players ── */}
      <div className="grid grid-cols-2 flex-1">
        {players.map((player, idx) => {
          const isActive = idx === activePlayerIndex;
          const remaining = leg.remainingScores[player.id] ?? 0;
          const setWins   = match.setWins[player.id] ?? 0;
          const legWins   = set.legWins[player.id] ?? 0;

          // Per-leg 3-dart average
          const turns = leg.turns.filter((t) => t.playerId === player.id && !t.isBust);
          const avg   = turns.length > 0
            ? (turns.reduce((s, t) => s + t.totalPoints, 0) / turns.length).toFixed(1)
            : '—';

          // Checkout suggestion for this player if score is in checkout range (2..170)
          const suggestion = getCheckoutSuggestion(remaining, match.settings.outMode);

          return (
            <div
              key={player.id}
              className="relative flex flex-col items-center justify-between px-[var(--space-panel)] py-[var(--space-section)] transition-smooth"
              style={{
                opacity: isActive ? 1 : 0.68,
                background: isActive ? 'var(--color-primary-soft)' : 'transparent',
                borderLeft: idx > 0 ? '1px solid var(--color-border)' : 'none',
              }}
            >
              {/* Active top bar */}
              {isActive && (
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ background: 'var(--color-primary)' }}
                />
              )}

              {/* Name & Player Info */}
              <div className="flex items-center justify-between w-full mb-1">
                <p
                  className="text-lg sm:text-xl font-bold tracking-wider uppercase truncate"
                  style={{ color: isActive ? 'var(--color-primary)' : 'var(--color-muted)' }}
                >
                  {player.name}
                </p>
                <span className="text-xs font-mono font-bold text-muted">
                  AVG: <strong className="text-text-soft text-sm">{avg}</strong>
                </span>
              </div>

              {/* Big score + plain text checkout hint side-by-side */}
              <div className="flex items-baseline justify-center gap-6 my-2 w-full flex-wrap">
                <span
                  className="font-display leading-none tabular-nums transition-smooth"
                  style={{
                    fontSize: 'var(--tv-font-score)',
                    color: isActive ? 'var(--color-primary)' : 'var(--color-text-soft)',
                  }}
                >
                  {remaining}
                </span>

                {/* Plain simple checkout text right next to remaining score without any effects/pills */}
                {suggestion && (
                  <span className="font-display text-3xl sm:text-4xl tracking-wider text-primary shrink-0 transition-smooth">
                    {suggestion.route.join(' ')}
                  </span>
                )}
              </div>

              {/* Leg / Set dots */}
              <div className="flex items-center justify-between w-full pt-3 mt-1 border-t border-white/5 text-xs font-bold text-muted uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <span>Sets:</span>
                  <div className="flex gap-1.5">
                    {Array.from({ length: match.settings.setsToWinMatch }).map((_, i) => (
                      <div
                        key={i}
                        className="w-3.5 h-3.5 rounded-full transition-smooth shadow-sm"
                        style={{ background: i < setWins ? 'var(--color-primary)' : 'var(--color-border)' }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span>Legs:</span>
                  <div className="flex gap-1.5">
                    {Array.from({ length: set.legsToWin }).map((_, i) => (
                      <div
                        key={i}
                        className="w-3.5 h-3.5 rounded-full transition-smooth shadow-sm"
                        style={{ background: i < legWins ? 'var(--color-secondary)' : 'var(--color-border)' }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
