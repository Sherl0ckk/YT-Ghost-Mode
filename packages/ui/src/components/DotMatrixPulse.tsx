import * as React from 'react';
import { cn } from '../utils/cn.js';

export interface DotMatrixPulseProps {
  active?: boolean;
  tone?: 'signal' | 'verified' | 'neutral';
  label?: string;
  elapsedSeconds?: number;
  className?: string;
}

const DELAYS_MS = [0, 120, 240, 120, 240, 360, 240, 360, 480];

/**
 * Beautiful UI-inspired 3x3 rhythmic dot-matrix status lockup.
 * Replaces generic circular spinners with an intentional hardware-grade live indicator.
 */
export function DotMatrixPulse({
  active = true,
  tone = 'signal',
  label,
  elapsedSeconds,
  className,
}: DotMatrixPulseProps) {
  const dotColor =
    tone === 'signal'
      ? 'bg-[#FF5A36]'
      : tone === 'verified'
        ? 'bg-[#2ECC71]'
        : 'bg-[#A1A09A]';

  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <span
        className="grid grid-cols-3 gap-[2px] w-[11px] h-[11px] shrink-0"
        aria-hidden="true"
      >
        {DELAYS_MS.map((delay, idx) => (
          <span
            key={idx}
            className={cn(
              'w-[2.5px] h-[2.5px] rounded-full',
              dotColor,
              active ? 'gw-dot-cell' : 'opacity-30'
            )}
            style={active ? { animationDelay: `${delay}ms` } : undefined}
          />
        ))}
      </span>
      {label ? (
        <span className="text-[12px] font-medium tracking-[-0.01em] text-[#F4F3EF]">
          {label}
        </span>
      ) : null}
      {typeof elapsedSeconds === 'number' ? (
        <span className="gw-font-mono text-[11px] text-[#8A8984]">
          {elapsedSeconds.toFixed(1)}s
        </span>
      ) : null}
    </span>
  );
}
