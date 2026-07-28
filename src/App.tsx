import { useGameStore } from './store/gameStore';
import type { MatchSettings } from './types/game';

import SetupScreen  from './components/SetupScreen';
import BullUpScreen from './components/BullUpScreen';
import GameScreen   from './components/GameScreen';
import GameOverScreen from './components/GameOverScreen';

function App() {
  const match             = useGameStore((s) => s.match);
  const activePlayerIndex = useGameStore((s) => s.activePlayerIndex);
  const { startMatch, resolveBullUp, reset } = useGameStore();

  // ── No match yet → Setup ──────────────────────────────────────────────────
  if (!match) {
    const handleStart = (settings: MatchSettings) => startMatch(settings);
    return <SetupScreen onStart={handleStart} />;
  }

  // ── Bull-Up phase ─────────────────────────────────────────────────────────
  if (match.status === 'BullUp') {
    return <BullUpScreen match={match} onResolve={resolveBullUp} />;
  }

  // ── Match finished ────────────────────────────────────────────────────────
  if (match.status === 'Finished') {
    return <GameOverScreen match={match} onNewMatch={reset} />;
  }

  // ── Ongoing game ──────────────────────────────────────────────────────────
  return (
    <GameScreen
      match={match}
      activePlayerIndex={activePlayerIndex}
      onReset={reset}
    />
  );
}

export default App;
