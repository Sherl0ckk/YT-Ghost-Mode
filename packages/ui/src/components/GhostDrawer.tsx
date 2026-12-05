import * as React from 'react';
import { Drawer } from 'vaul';
import { cn } from '../utils/cn.js';

export interface GhostDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Specialist gesture-physics drawer powered by Vaul.
 * Gives mobile web and extension popups authentic drag-resistance dismissal.
 */
export function GhostDrawer({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  className,
}: GhostDrawerProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px]" />
        <Drawer.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-[14px]',
            'bg-[#121214] text-[#F4F3EF] outline-none',
            'shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_-12px_40px_rgba(0,0,0,0.7)]',
            className
          )}
        >
          <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-white/15" />
          <div className="px-4 pt-3 pb-4">
            <Drawer.Title className="gw-font-serif text-[20px] leading-tight text-[#F4F3EF]">
              {title}
            </Drawer.Title>
            {subtitle ? (
              <Drawer.Description className="text-[12px] text-[#8A8984] mt-0.5">
                {subtitle}
              </Drawer.Description>
            ) : null}
            <div className="mt-3.5">{children}</div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
