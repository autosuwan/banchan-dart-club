import type { OutMode } from '../types/game';
import { getCheckoutSuggestion } from '../engine/checkoutHelper';
import { IconTarget } from './Icons';

interface CheckoutBannerProps {
  remaining: number;
  outMode: OutMode;
}

function isDoubleSegment(seg: string) {
  return seg.startsWith('D') || seg === 'BULL';
}

export default function CheckoutBanner({ remaining, outMode }: CheckoutBannerProps) {
  const suggestion = getCheckoutSuggestion(remaining, outMode);
  if (!suggestion) return null;

  return (
    <div
      className="flex items-center gap-4 px-6 py-3 border-t border-border bg-primary/5"
    >
      <IconTarget size={16} className="text-primary shrink-0" />
      <span className="text-xs font-bold uppercase tracking-widest text-primary-dark">
        Checkout
      </span>
      <div className="flex items-center gap-1.5">
        {suggestion.route.map((seg, i) => (
          <span key={i} className="flex items-center gap-1.5">
            {i > 0 && (
              <span className="text-border text-xs">›</span>
            )}
            <span
              className="font-display text-base px-2 py-0.5 rounded"
              style={{
                color: isDoubleSegment(seg) ? 'var(--color-danger)' : 'var(--color-primary)',
                background: isDoubleSegment(seg)
                  ? 'var(--color-danger-soft)'
                  : 'var(--color-primary-soft)',
              }}
            >
              {seg}
            </span>
          </span>
        ))}
      </div>
      <div className="ml-auto flex items-baseline gap-1">
        <span className="font-display text-xl text-primary">
          {suggestion.dartsNeeded}
        </span>
        <span className="text-xs text-muted uppercase">darts</span>
      </div>
    </div>
  );
}
