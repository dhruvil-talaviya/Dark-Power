'use client';

import React from 'react';
import Image from 'next/image';

export function DarkPowerLogo({
  size = 'md',
}: {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'emblem' | 'photo';
}) {
  const dims =
    size === 'sm'
      ? { w: 72, h: 44 }
      : size === 'lg'
        ? { w: 128, h: 78 }
        : { w: 96, h: 58 };

  return (
    <div
      className="relative shrink-0 flex items-center justify-center"
      style={{ width: dims.w, height: dims.h }}
    >
      <Image
        src="/brand/dark-power-logo.png"
        alt="Dark Power Chocolate"
        fill
        unoptimized
        className="object-contain"
      />
    </div>
  );
}
