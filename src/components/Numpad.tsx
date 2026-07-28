import { useCallback, useEffect, useState } from 'react';
import { IconUndo, IconRedo } from './Icons';
import { isImpossible3DartScore } from '../engine/gameEngine';

const PAD_LAYOUT = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['CLR', '0', '⌫'],
];

interface NumpadProps {
  onSubmit: (score: number) => void;
  remainingScore: number;
  disabled?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

export default function Numpad({
  onSubmit,
  remainingScore,
  disabled = false,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
}: NumpadProps) {
  const [input, setInput] = useState('');

  const hasInput     = input !== '';
  const inputNum     = hasInput ? parseInt(input, 10) : 0;
  const isBust       = inputNum > remainingScore;
  const isImpossible = isImpossible3DartScore(inputNum);
  const isValid      = hasInput && inputNum >= 0 && !isImpossible && !isBust;

  const handleKey = useCallback((key: string) => {
    if (disabled) return;
    if (key === 'CLR') return setInput('');
    if (key === '⌫')  return setInput((p) => p.slice(0, -1));
    if (input.length >= 3) return;
    const next = input + key;
    if (parseInt(next, 10) > 180) return;
    setInput(next);
  }, [disabled, input]);

  const handleSubmit = useCallback(() => {
    if (disabled || !isValid) return;
    onSubmit(inputNum);
    setInput('');
  }, [disabled, inputNum, isValid, onSubmit]);

  // Physical Keyboard Support (0-9, Backspace, Enter, Escape, Ctrl+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;

      // Ignore if typing inside an input/textarea element elsewhere (e.g. settings)
      const target = e.target;
      if (
        target instanceof HTMLElement
        && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)
      ) return;

      // Digits 0-9
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleKey(e.key);
      }
      // Backspace -> Delete last digit
      else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKey('⌫');
      }
      // Escape or Delete -> Clear
      else if (e.key === 'Escape' || e.key === 'Delete') {
        e.preventDefault();
        handleKey('CLR');
      }
      // Enter -> Submit the entered score
      else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
      // Shortcuts for Undo / Redo (Ctrl+Z / Cmd+Z)
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          onRedo?.();
        } else {
          onUndo?.();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, handleKey, handleSubmit, onUndo, onRedo]);

  let displayColor = 'var(--color-primary)';
  if (isImpossible || isBust) displayColor = 'var(--color-danger)';
  else if (input === '') displayColor = 'var(--color-text-soft)';

  return (
    <div className="flex flex-col gap-[var(--space-section)] w-full max-w-2xl mx-auto justify-between h-full min-h-0">

      {/* Score display (High contrast & clear) */}
      <div
        className="flex flex-col items-center justify-center rounded-2xl border-2 px-2 py-1 transition-smooth"
        style={{
          minHeight: '20px',
          borderColor: (isImpossible || isBust) ? 'var(--color-danger)' : input !== '' ? 'var(--color-primary)' : 'var(--color-border)',
          background: 'var(--color-surface-muted)',
        }}
      >
        <div className="flex items-baseline gap-2">
          <span
            className="font-display text-5xl leading-none tabular-nums transition-smooth"
            style={{ color: displayColor }}
          >
            {hasInput ? input : '—'}
          </span>
        </div>
      </div>

      {/* Quick Action Bar: Undo | Redo | Confirm */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          onClick={onUndo}
          disabled={disabled || !canUndo}
          className="flex min-h-[var(--size-control)] items-center justify-center gap-2 rounded-xl text-sm sm:text-base font-bold transition-smooth active:scale-95 disabled:opacity-25 border border-border bg-surface-muted text-text-soft hover:text-white hover:border-muted"
          title="ย้อนกลับ (Ctrl+Z)"
        >
          <IconUndo size={18} />
          <span>ย้อนกลับ</span>
        </button>
        <button
          onClick={onRedo}
          disabled={disabled || !canRedo}
          className="flex min-h-[var(--size-control)] items-center justify-center gap-2 rounded-xl text-sm sm:text-base font-bold transition-smooth active:scale-95 disabled:opacity-25 border border-border bg-surface-muted text-text-soft hover:text-white hover:border-muted"
          title="ทำซ้ำ (Ctrl+Shift+Z)"
        >
          <IconRedo size={18} />
          <span>ทำซ้ำ</span>
        </button>
        <button
          onClick={handleSubmit}
          disabled={disabled || !isValid}
          className="flex min-h-[var(--size-control)] items-center justify-center gap-1.5 rounded-xl font-display text-lg sm:text-xl tracking-wider transition-smooth active:scale-95 disabled:opacity-25 bg-primary-strong text-black hover:bg-primary"
          title="ยืนยันคะแนน (Enter)"
        >
          <span>ยืนยันคะแนน</span>
        </button>
      </div>

      {/* Compact Numpad grid (Sleek keyboard-fallback buttons) */}
      <div className="grid flex-1 min-h-0 grid-cols-3 grid-rows-4 gap-2.5">
        {PAD_LAYOUT.flat().map((key) => {
          const isAction = key === 'CLR' || key === '⌫';
          return (
            <button
              key={key}
              onClick={() => handleKey(key)}
              disabled={disabled}
              className="flex min-h-[var(--size-control)] items-center justify-center rounded-xl font-display text-3xl sm:text-4xl transition-smooth active:scale-90 disabled:opacity-30"
              aria-label={key === 'CLR' ? 'ล้างคะแนน' : key === '⌫' ? 'ลบตัวเลขล่าสุด' : `เลข ${key}`}
              style={{
                background: isAction ? 'transparent' : 'var(--color-surface-raised)',
                color: key === 'CLR' ? 'var(--color-danger)' : 'white',
                border: `1px solid var(--color-border)`,
              }}
            >
              {key}
            </button>
          );
        })}
      </div>

      {/* Keyboard helper text */}
      <p className="text-center text-xs sm:text-sm text-muted font-medium">
        คีย์บอร์ด: 0–9 ใส่คะแนน · Enter ยืนยัน · Backspace ลบ · Escape ล้าง
      </p>
    </div>
  );
}
