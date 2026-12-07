'use client';

import { useEffect } from 'react';

export function useScrollLock(locked: boolean, onEscape?: () => void) {
  useEffect(() => {
    if (!locked || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }

    const html = document.documentElement;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPaddingRight = body.style.paddingRight;
    const prevOverscroll = html.style.overscrollBehaviorY;

    const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
    html.style.overscrollBehaviorY = 'contain';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscape?.();
      }
    };

    if (onEscape) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPaddingRight;
      html.style.overscrollBehaviorY = prevOverscroll;
      if (onEscape) {
        document.removeEventListener('keydown', handleKeyDown);
      }
    };
  }, [locked, onEscape]);
}
