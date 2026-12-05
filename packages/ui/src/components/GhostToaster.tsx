import * as React from 'react';
import { Toaster } from 'sonner';

/**
 * Specialist stacked notification toasts powered by Sonner.
 * Styled to match GhostWatch's Warm Carbon hairline aesthetic.
 */
export function GhostToaster() {
  return (
    <Toaster
      theme="dark"
      position="bottom-center"
      toastOptions={{
        style: {
          background: '#161619',
          color: '#F4F3EF',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '8px',
          fontSize: '12.5px',
          fontFamily: 'var(--gw-font-sans)',
          boxShadow: '0 12px 28px -8px rgba(0, 0, 0, 0.7)',
        },
      }}
    />
  );
}
