'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { RefreshCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dark Power route error:', error);
  }, [error]);

  return (
    <div className="min-h-[75dvh] bg-[#F1E8DA] text-[#29150F] flex items-center justify-center px-6 py-16">
      <div className="max-w-md w-full rounded-3xl border border-[#E3BE9E] bg-[#FFFDF9] p-8 text-center shadow-[0_14px_40px_rgba(71,40,7,0.08)] space-y-5">
        <p className="text-[11px] uppercase tracking-[0.26em] text-[#946B4A] font-semibold">
          Dark Power Atelier
        </p>
        <h1 className="font-serif text-3xl text-[#472807]">
          Let&apos;s Refresh This Page
        </h1>
        <p className="text-sm text-[#946B4A] leading-relaxed">
          A temporary connection or page update interrupted loading. Refresh to restore your session cleanly.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#472807] transition-colors"
          >
            <RefreshCcw className="w-3.5 h-3.5" /> Refresh Page
          </button>
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto px-6 py-3 border border-[#472807] text-[#472807] rounded-full text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#FFDEC1] transition-colors"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-3 text-xs uppercase tracking-[0.16em] text-[#7A2326] underline underline-offset-4 font-semibold"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
