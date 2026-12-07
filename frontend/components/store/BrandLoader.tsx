import React from 'react';
import { DarkPowerLogo } from './DarkPowerLogo';

export function BrandLoader({ label = 'Preparing your Dark Power experience' }: { label?: string }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex h-[100dvh] w-screen items-center justify-center bg-[#F1E8DA]/95 backdrop-blur-xs px-6"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="brand-loader-logo" aria-hidden="true">
        <span className="sm:hidden flex items-center justify-center">
          <DarkPowerLogo size="sm" />
        </span>
        <span className="hidden sm:flex items-center justify-center">
          <DarkPowerLogo size="md" />
        </span>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
