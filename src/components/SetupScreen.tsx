import { useId, useState } from 'react';
import type { MatchSettings, Player, AIDifficulty, GameType, OutMode } from '../types/game';
import { AI_BOT_PROFILES } from '../engine/aiEngine';
import { nanoid } from 'nanoid';
import {
  IconTarget, IconBot, IconUsers,
  IconMinus, IconPlus, IconShield, IconZap,
} from './Icons';
import BrandLogo from './BrandLogo';

interface SetupScreenProps {
  onStart: (settings: MatchSettings) => void;
}

const GAME_TYPES: { label: string; value: GameType }[] = [
  { label: '501', value: 501 },
  { label: '701', value: 701 },
  { label: '1001', value: 1001 },
];

const DIFFICULTY_LABELS: Record<AIDifficulty, string> = {
  Easy:   'ง่าย',
  Medium: 'ปานกลาง',
  Hard:   'ยาก',
  Pro:    'โปร',
};

export default function SetupScreen({ onStart }: SetupScreenProps) {
  const [gameMode, setGameMode] = useState<'VsComputer' | 'PassAndPlay'>('VsComputer');
  const [gameType, setGameType] = useState<GameType>(501);
  const [outMode, setOutMode]   = useState<OutMode>('DoubleOut');
  const [legsToWinSet, setLegs] = useState(3);
  const [setsToWinMatch, setSets] = useState(1);
  const [difficulty, setDifficulty] = useState<AIDifficulty>('Medium');
  const [p1Name, setP1Name] = useState('ผู้เล่น 1');
  const [p2Name, setP2Name] = useState('ผู้เล่น 2');

  const handleStart = () => {
    const p1: Player = { id: nanoid(), name: p1Name.trim() || 'ผู้เล่น 1', avatarEmoji: '●', isBot: false };
    let players: Player[];
    if (gameMode === 'VsComputer') {
      const bot: Player = {
        id: nanoid(), name: `CPU · ${DIFFICULTY_LABELS[difficulty]}`,
        avatarEmoji: '▲', isBot: true, botProfile: AI_BOT_PROFILES[difficulty],
      };
      players = [p1, bot];
    } else {
      const p2: Player = { id: nanoid(), name: p2Name.trim() || 'ผู้เล่น 2', avatarEmoji: '●', isBot: false };
      players = [p1, p2];
    }
    onStart({ gameMode, gameType, outMode, legsToWinSet, setsToWinMatch, players });
  };

  return (
    // Outer padding here doubles as the TV "safe area" — most wall-mounted TVs/panels
    // crop or blur a few percent at the edges, so nothing important should sit flush
    // against the viewport border. h-screen + overflow-hidden keeps this a single,
    // non-scrolling frame at 1920x1080.
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-background p-[var(--space-screen)] gap-[var(--space-section)]">

      {/* ── Header (Framed Standalone Card) ── */}
      <header
        className="flex items-center justify-between px-[var(--space-panel)] py-[var(--space-section)] shrink-0 rounded-2xl shadow-md transition-smooth bg-surface border border-border"
      >
        <BrandLogo className="h-16 w-auto max-w-[13rem]" />
        <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-muted border border-border text-sm font-mono font-bold text-text-soft">
          <IconTarget size={18} className="text-primary" />
          TV WALL DISPLAY
        </div>
      </header>

      {/* ── Main Container (Framed Standalone Card with Rich Padding) ── */}
      <main
        className="relative isolate flex-1 min-h-0 overflow-hidden rounded-3xl px-[var(--space-panel)] pb-[var(--space-panel)] pt-15 shadow-xl flex flex-col items-center gap-50 transition-smooth bg-surface border border-border"
      >
        <BrandLogo
          decorative
          className="pointer-events-none absolute inset-1/2 z-0 w-[min(62vw,52rem)] max-w-none -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.07]"
        />

        <div className="relative z-10 w-[80%] grid grid-cols-1 lg:grid-cols-2 gap-x-[clamp(2rem,5vw,6rem)] gap-y-[var(--space-section)]">

          {/* ─ Game Mode ─ */}
          <FieldGroup label="โหมดการแข่งขัน">
            <div className="flex gap-[var(--space-section)]">
              <ToggleBtn
                active={gameMode === 'VsComputer'}
                onClick={() => setGameMode('VsComputer')}
                icon={<IconBot size={22} />}
                label="แข่งกับ AI (บอท)"
              />
              <ToggleBtn
                active={gameMode === 'PassAndPlay'}
                onClick={() => setGameMode('PassAndPlay')}
                icon={<IconUsers size={22} />}
                label="แข่งกันเอง 2 คน"
              />
            </div>
          </FieldGroup>

          {/* ─ Starting Score ─ */}
          <FieldGroup label="คะแนนเริ่มต้น">
            <div className="flex gap-[var(--space-section)]">
              {GAME_TYPES.map((gt) => (
                <ToggleBtn
                  key={String(gt.value)}
                  active={gameType === gt.value}
                  onClick={() => setGameType(gt.value)}
                  label={gt.label}
                />
              ))}
            </div>
          </FieldGroup>

          {/* ─ Players / AI Difficulty ─ */}
          <FieldGroup label="ผู้เล่นและการตั้งค่า">
            <div className="flex flex-col gap-[var(--space-section)]">
              <NameInput
                label="P1"
                value={p1Name}
                onChange={setP1Name}
                accentColor="var(--color-primary)"
              />
              {gameMode === 'PassAndPlay' ? (
                <NameInput
                  label="P2"
                  value={p2Name}
                  onChange={setP2Name}
                  accentColor="var(--color-secondary)"
                />
              ) : (
                <div className="pt-2">
                  <p className="text-xs sm:text-sm font-bold text-muted mb-2.5 uppercase tracking-widest">
                    ระดับความยากของ AI
                  </p>
                  <div className="grid grid-cols-4 gap-2.5">
                    {(['Easy', 'Medium', 'Hard', 'Pro'] as AIDifficulty[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        aria-pressed={difficulty === d}
                        className="min-h-[var(--size-control)] rounded-xl text-sm sm:text-base font-bold transition-smooth border active:scale-95 select-none"
                        style={{
                          background: difficulty === d ? 'var(--color-danger-strong)' : 'var(--color-surface-raised)',
                          color: difficulty === d ? '#fff' : 'var(--color-muted)',
                          borderColor: difficulty === d ? 'var(--color-danger-strong)' : 'var(--color-border)',
                        }}
                      >
                        {DIFFICULTY_LABELS[d]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </FieldGroup>

          {/* ─ Checkout Rule ─ */}
          <FieldGroup label="กฎการปิดเกมและจำนวนรอบ">
            <div className="flex gap-[var(--space-section)] mb-[var(--space-section)]">
              <ToggleBtn
                active={outMode === 'DoubleOut'}
                onClick={() => setOutMode('DoubleOut')}
                icon={<IconShield size={22} />}
                label="Double Out"
              />
              <ToggleBtn
                active={outMode === 'StraightOut'}
                onClick={() => setOutMode('StraightOut')}
                icon={<IconZap size={22} />}
                label="Straight Out"
              />
            </div>

            {/* Legs & Sets steppers */}
            <div className="flex gap-[clamp(2rem,4vw,5rem)] pt-2">
              <Stepper label="Legs (ต่อ Set)" value={legsToWinSet} min={1} max={9} onChange={setLegs} />
              <Stepper label="Sets (ตัดสินแมตช์)" value={setsToWinMatch} min={1} max={9} onChange={setSets} />
            </div>
          </FieldGroup>
        </div>

        {/* ─ Summary Strip & Start CTA ─ */}
        <div
          className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-[var(--space-section)] pt-[var(--space-section)] border-t border-border"
        >
          {/* Summary badges */}
          <div className="flex flex-wrap items-center gap-3 text-base font-mono font-bold text-text-soft">
            <span className="px-4 py-2 rounded-xl bg-surface-raised border border-border shadow-sm">
              GAME {gameType}
            </span>
            <span className="px-4 py-2 rounded-xl bg-surface-raised border border-border shadow-sm">
              {outMode === 'DoubleOut' ? 'Double Out' : 'Straight Out'}
            </span>
            <span className="px-4 py-2 rounded-xl bg-surface-raised border border-border shadow-sm text-primary">
              {legsToWinSet} Legs · {setsToWinMatch} Set{setsToWinMatch > 1 ? 's' : ''}
            </span>
          </div>

          {/* Start CTA */}
          <div className='border-1 border-primary-strong rounded-2xl'>
          <button
            onClick={handleStart}
            className="border-2 border-black w-full sm:w-auto min-h-[var(--size-control)] flex items-center justify-center gap-3.5 px-[clamp(2rem,4vw,5rem)] rounded-2xl font-display font-bold text-2xl sm:text-3xl tracking-widest text-black transition-smooth active:scale-95 shadow-2xl hover:brightness-110 select-none bg-primary-strong"
          >
            <span>เริ่มเกม</span>
          </button>
          </div>
        </div>
      </main>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm sm:text-base font-bold uppercase tracking-widest text-muted">
        {label}
      </p>
      {children}
    </div>
  );
}

function ToggleBtn({
  active, onClick, label, icon,
}: {
  active: boolean; onClick: () => void; label: string; icon?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className="flex-1 min-h-[var(--size-control)] flex items-center justify-center gap-2.5 px-[var(--space-control-x)] rounded-2xl text-base sm:text-lg font-bold transition-smooth active:scale-95 shadow-md select-none"
      style={{
        background: active ? 'var(--color-primary-strong)' : 'var(--color-surface-raised)',
        color: active ? '#000' : 'var(--color-text-soft)',
        border: active ? '2px solid var(--color-primary)' : '2px solid var(--color-border)',
      }}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function NameInput({
  label, value, onChange, accentColor,
}: {
  label: string; value: string; onChange: (v: string) => void; accentColor: string;
}) {
  const inputId = useId();

  return (
    <div
      className="flex min-h-[var(--size-control)] items-center gap-4 px-[var(--space-control-x)] rounded-2xl border transition-smooth bg-surface-raised shadow-sm"
      style={{ borderColor: 'var(--color-border)' }}
    >
      <label
        htmlFor={inputId}
        className="text-sm font-bold px-3 py-1 rounded-lg shrink-0 uppercase tracking-widest font-mono"
        style={{ background: 'var(--color-surface-muted)', color: accentColor, border: `1px solid ${accentColor}` }}
      >
        {label}
      </label>
      <input
        id={inputId}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={20}
        className="flex-1 min-w-0 bg-transparent text-lg sm:text-xl font-bold outline-none text-white placeholder:text-muted placeholder:font-normal"
        placeholder="พิมพ์ชื่อผู้เล่น..."
      />
    </div>
  );
}

function Stepper({
  label, value, min, max, onChange,
}: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs sm:text-sm text-muted uppercase tracking-widest font-bold">
        {label}
      </span>
      <div className="flex items-center gap-4">
        <button
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`ลด ${label}`}
          className="size-[var(--size-control)] rounded-xl border-2 border-border bg-surface-raised flex items-center justify-center text-white transition-smooth hover:border-muted active:scale-90 shadow-sm select-none disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          <IconMinus size={22} />
        </button>
        <span className="font-display text-4xl sm:text-5xl text-primary w-12 text-center tabular-nums leading-none">
          {value}
        </span>
        <button
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`เพิ่ม ${label}`}
          className="size-[var(--size-control)] rounded-xl border-2 border-border bg-surface-raised flex items-center justify-center text-white transition-smooth hover:border-muted active:scale-90 shadow-sm select-none disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100"
        >
          <IconPlus size={22} />
        </button>
      </div>
    </div>
  );
}
