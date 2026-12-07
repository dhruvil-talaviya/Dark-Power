'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export type ButtonFlavour = 'mango' | 'vanilla' | 'rose';
export type ButtonVariant = 'primary' | 'outline' | 'ivory';

interface AnimatedLuxuryButtonProps {
  href: string;
  label: string;
  variant?: ButtonVariant;
  flavour?: ButtonFlavour;
  size?: 'sm' | 'md' | 'lg';
  fullWidthOnMobile?: boolean;
  className?: string;
}

const FLAVOUR_ACCENTS: Record<
  ButtonFlavour,
  { border: string; ring: string; dot: string; chip: string }
> = {
  mango: {
    border: 'border-[#E6A638]/75',
    ring: 'hover:border-[#E6A638] hover:shadow-[0_14px_30px_rgba(230,166,56,0.28)]',
    dot: 'bg-[#E6A638]',
    chip: 'bg-[#E6A638] text-[#29150F]',
  },
  vanilla: {
    border: 'border-[#D9AE61]/80',
    ring: 'hover:border-[#F0E2C9] hover:shadow-[0_14px_30px_rgba(217,174,97,0.26)]',
    dot: 'bg-[#F0E2C9]',
    chip: 'bg-[#F0E2C9] text-[#29150F]',
  },
  rose: {
    border: 'border-[#DCA3A6]/80',
    ring: 'hover:border-[#DCA3A6] hover:shadow-[0_14px_30px_rgba(220,163,166,0.28)]',
    dot: 'bg-[#DCA3A6]',
    chip: 'bg-[#DCA3A6] text-[#29150F]',
  },
};

export function AnimatedLuxuryButton({
  href,
  label,
  variant = 'primary',
  flavour,
  size = 'md',
  fullWidthOnMobile = false,
  className = '',
}: AnimatedLuxuryButtonProps) {
  const fAccent = flavour ? FLAVOUR_ACCENTS[flavour] : null;

  const sizeClass =
    size === 'sm'
      ? 'px-4 py-2 text-xs gap-2.5'
      : size === 'lg'
        ? 'px-7 py-3.5 sm:px-8 sm:py-4 text-xs sm:text-sm gap-3'
        : 'px-6 py-3 text-xs sm:text-sm gap-3';

  const variantClass =
    variant === 'outline'
      ? 'bg-[#FFFDF9] text-[#29150F] border-[#946B4A]/45 hover:bg-[#29150F] hover:text-[#FBF8F1] hover:border-[#29150F] shadow-[0_8px_22px_rgba(41,21,15,0.06)]'
      : variant === 'ivory'
        ? 'bg-[#FBF8F1] text-[#29150F] border-[#D9AE61]/60 hover:bg-[#D9AE61] hover:text-[#29150F] shadow-[0_10px_26px_rgba(41,21,15,0.16)]'
        : `bg-[#29150F] text-[#FBF8F1] ${
            fAccent
              ? `${fAccent.border} ${fAccent.ring}`
              : 'border-[#D9AE61]/55 hover:border-[#D9AE61] hover:shadow-[0_14px_30px_rgba(41,21,15,0.24)]'
          } shadow-[0_10px_24px_rgba(41,21,15,0.16)]`;

  const chipClass =
    variant === 'outline'
      ? 'bg-[#29150F]/10 text-[#29150F] group-hover:bg-[#D9AE61] group-hover:text-[#29150F]'
      : variant === 'ivory'
        ? 'bg-[#29150F] text-[#FBF8F1]'
        : fAccent
          ? fAccent.chip
          : 'bg-[#D9AE61]/20 text-[#D9AE61] group-hover:bg-[#D9AE61] group-hover:text-[#29150F]';

  return (
    <motion.div
      initial={{ y: 8 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={{ y: -2, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={fullWidthOnMobile ? 'w-full sm:w-auto inline-block' : 'inline-block'}
    >
      <Link
        href={href}
        className={`group relative overflow-hidden inline-flex items-center justify-center rounded-full border font-semibold tracking-wide transition-all duration-300 whitespace-nowrap ${sizeClass} ${variantClass} ${
          fullWidthOnMobile ? 'w-full sm:w-auto' : ''
        } ${className}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-full w-2/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/18 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[280%]"
        />
        {fAccent && (
          <span
            aria-hidden="true"
            className={`relative h-2 w-2 rounded-full ${fAccent.dot} shrink-0 ring-2 ring-white/20`}
          />
        )}
        <span className="relative">{label}</span>
        <span
          className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-all duration-300 group-hover:translate-x-0.5 ${chipClass}`}
        >
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
        </span>
      </Link>
    </motion.div>
  );
}
