import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '../utils/cn.js';

export interface TactileGhostSwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  sublabel?: string;
  className?: string;
}

/**
 * RareUI-inspired hardware-grade Master Shield Toggle.
 * Built on Radix Switch primitives for full keyboard & ARIA accessibility,
 * styled with recessed obsidian housing and a Phosphor Vermilion active indicator.
 */
export function TactileGhostSwitch({
  checked,
  onCheckedChange,
  disabled,
  label,
  sublabel,
  className,
}: TactileGhostSwitchProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-[10px] px-3.5 py-3',
        'bg-[#141417] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.08)]',
        className
      )}
    >
      <div className="min-w-0">
        {label ? (
          <div className="text-[13px] font-medium tracking-[-0.01em] text-[#F4F3EF]">
            {label}
          </div>
        ) : null}
        {sublabel ? (
          <div className="text-[11.5px] text-[#8A8984] truncate mt-0.5">{sublabel}</div>
        ) : null}
      </div>

      <SwitchPrimitive.Root
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-label={label ?? 'Toggle Ghost Shield'}
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-[3px]',
          'transition-[background-color,box-shadow] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]/60',
          'disabled:cursor-not-allowed disabled:opacity-45',
          checked
            ? 'bg-[#FF5A36] shadow-[inset_0_1px_2px_rgba(0,0,0,0.3),0_0_16px_-2px_rgba(255,90,54,0.45)]'
            : 'bg-[#0B0B0C] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.09)]'
        )}
      >
        <SwitchPrimitive.Thumb
          className={cn(
            'pointer-events-none block h-[22px] w-[22px] rounded-full bg-[#F4F3EF]',
            'shadow-[0_2px_6px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.9)]',
            'transition-transform duration-[200ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform',
            checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </SwitchPrimitive.Root>
    </div>
  );
}
