import React from 'react';
import { DarkPowerLogo } from './DarkPowerLogo';

export function BrandLoader({ label = 'Preparing your Dark Power experience' }: { label?: string }) {
  return (
    <div
      className="flex min-h-[65svh] sm:min-h-screen w-full items-center justify-center bg-[#F1E8DA] px-6"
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
