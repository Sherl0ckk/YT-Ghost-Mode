import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../utils/cn.js';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium select-none',
    'rounded-[6px] text-[13px] tracking-[-0.01em]',
    'transition-[transform,opacity,background-color,box-shadow] duration-[160ms] ease-[cubic-bezier(0.16,1,0.3,1)]',
    'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]/60',
  ].join(' '),
  {
    variants: {
      variant: {
        primary:
          'bg-[#F4F3EF] text-[#0B0B0C] hover:bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(0,0,0,0.4)]',
        signal:
          'bg-[#FF5A36] text-[#0B0B0C] font-semibold hover:bg-[#ff6e4e] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_16px_-4px_rgba(255,90,54,0.45)]',
        surface:
          'bg-[#19191C] text-[#F4F3EF] hover:bg-[#232328] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.08)]',
        ghost:
          'bg-transparent text-[#A1A09A] hover:text-[#F4F3EF] hover:bg-white/[0.05]',
        danger:
          'bg-red-500/12 text-red-300 hover:bg-red-500/20 shadow-[0_0_0_1px_rgba(239,68,68,0.22)]',
      },
      size: {
        sm: 'h-7 px-2.5 text-[12px]',
        md: 'h-9 px-3.5 text-[13px]',
        lg: 'h-10 px-5 text-[14px]',
        icon: 'h-8 w-8 p-0',
      },
    },
    defaultVariants: {
      variant: 'surface',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  }
);
Button.displayName = 'Button';
