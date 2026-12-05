import * as React from 'react';
import NumberFlow from '@number-flow/react';
import { cn } from '../utils/cn.js';

export interface MetricTickerProps {
  value: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

/**
 * Specialist numeric counter powered by @number-flow/react.
 * Guarantees tabular-nums layout stability and smooth spring digit transitions.
 */
export function MetricTicker({ value, suffix, prefix, className }: MetricTickerProps) {
  return (
    <span className={cn('gw-font-mono inline-flex items-baseline', className)}>
      <NumberFlow value={value} prefix={prefix} suffix={suffix} />
    </span>
  );
}
