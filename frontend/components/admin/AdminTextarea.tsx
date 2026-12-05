'use client';

import React from 'react';

export function AdminTextarea({
  className = '',
  helperText,
  showCount = true,
  value,
  maxLength,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  helperText?: React.ReactNode;
  showCount?: boolean;
}) {
  const currentValue = value == null ? '' : String(value);
  const hasFooter = Boolean(helperText) || (showCount && typeof maxLength === 'number');

  return (
    <div className="space-y-1.5">
      <textarea
        {...props}
        value={currentValue}
        maxLength={maxLength}
        className={`min-h-[6.5rem] w-full resize-y rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm leading-6 text-[#472807] placeholder:text-[#946B4A]/70 transition-colors focus:bg-[#FFFDF9] focus:border-[#7A2326] focus:outline-none focus:ring-2 focus:ring-[#7A2326]/15 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      />
      {hasFooter && (
        <div className="flex items-center justify-between gap-3 text-[10px] leading-4 text-[#946B4A]">
          <span>{helperText}</span>
          {showCount && typeof maxLength === 'number' && (
            <span className="shrink-0 tabular-nums">
              {currentValue.length}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
