'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface LuxurySelectOption {
  value: string;
  label: string;
  badge?: string;
}

export function LuxurySelect({
  value,
  onChange,
  options,
  placeholder = 'Select option',
  ariaLabel,
  variant = 'pill',
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  options: LuxurySelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  variant?: 'pill' | 'field';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const triggerClasses =
    variant === 'pill'
      ? 'px-5 py-2.5 rounded-full text-xs sm:text-sm tracking-wide font-medium'
      : 'px-4 py-3 rounded-xl text-sm';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel || placeholder}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-3 bg-[#FFFDF9] border transition-colors text-left focus:outline-none ${
          open
            ? 'border-[#7A2326] ring-2 ring-[#FF8AA2]/35'
            : 'border-[#E3BE9E] hover:border-[#946B4A]'
        } text-[#472807] ${triggerClasses}`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <ChevronDown
          className={`w-4 h-4 text-[#7A2326] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel || placeholder}
          className="absolute left-0 right-0 mt-2 min-w-[210px] bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl shadow-[0_18px_42px_rgba(71,40,7,0.14)] p-1.5 z-50 max-h-64 overflow-y-auto"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-left text-xs sm:text-sm transition-colors ${
                    isSelected
                      ? 'bg-[#FFDEC1] text-[#7A2326] font-semibold'
                      : 'text-[#472807] hover:bg-[#FFDEC1]/45'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span className="flex items-center gap-2 shrink-0">
                    {opt.badge && (
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FF8AA2]/25 text-[#472807]">
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#7A2326]" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
