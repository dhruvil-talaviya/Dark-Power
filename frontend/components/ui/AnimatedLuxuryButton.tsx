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
  { border: string; ring: string; chip: string }
> = {
  mango: {
    border: 'border-[#E6A638]/85',
    ring: 'hover:border-[#E6A638] hover:shadow-[0_14px_30px_rgba(230,166,56,0.28)]',
    chip: 'bg-[#E6A638] text-[#29150F]',
  },
  vanilla: {
    border: 'border-[#D9AE61]/85',
    ring: 'hover:border-[#F0E2C9] hover:shadow-[0_14px_30px_rgba(217,174,97,0.26)]',
    chip: 'bg-[#F0E2C9] text-[#29150F]',
  },
  rose: {
    border: 'border-[#DCA3A6]/85',
    ring: 'hover:border-[#DCA3A6] hover:shadow-[0_14px_30px_rgba(220,163,166,0.28)]',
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
        ? 'px-6 py-3 sm:px-8 sm:py-3.5 text-xs sm:text-sm gap-3'
        : 'px-6 py-2.5 sm:px-7 sm:py-3 text-xs sm:text-sm gap-3';

  const variantClass =
    variant === 'outline'
      ? 'bg-[#FFFDF9] text-[#29150F] border-[#946B4A]/45 hover:bg-[#29150F] hover:text-[#FBF8F1] hover:border-[#29150F] shadow-[0_8px_22px_rgba(41,21,15,0.06)]'
      : variant === 'ivory'
        ? 'bg-[#FBF8F1] text-[#29150F] border-[#D9AE61]/70 hover:bg-[#D9AE61] hover:text-[#29150F] shadow-[0_10px_26px_rgba(41,21,15,0.16)]'
        : `bg-[#29150F] text-[#FBF8F1] ring-1 ring-inset ring-white/10 ${
            fAccent
              ? `${fAccent.border} ${fAccent.ring}`
              : 'border-[#D9AE61]/65 hover:border-[#D9AE61] hover:shadow-[0_14px_30px_rgba(41,21,15,0.26)]'
          } shadow-[0_12px_28px_rgba(41,21,15,0.18)]`;

  const chipClass =
    variant === 'outline'
      ? 'bg-[#29150F]/10 text-[#29150F] group-hover:bg-[#D9AE61] group-hover:text-[#29150F]'
      : variant === 'ivory'
        ? 'bg-[#29150F] text-[#FBF8F1]'
        : fAccent
          ? fAccent.chip
          : 'bg-[#D9AE61] text-[#29150F]';

  return (
    <motion.div
      initial={{ opacity: 0.25, y: 20, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.2 }}
      whileHover={{ y: -2, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={fullWidthOnMobile ? 'w-full sm:w-auto inline-block' : 'inline-block'}
    >
      <Link
        href={href}
        className={`group relative overflow-hidden inline-flex items-center justify-center rounded-full border font-semibold tracking-[0.03em] transition-all duration-300 whitespace-nowrap ${sizeClass} ${variantClass} ${
          fullWidthOnMobile ? 'w-full sm:w-auto' : ''
        } ${className}`}
      >
        <motion.span
          aria-hidden="true"
          animate={{ x: ['-130%', '260%'] }}
          transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.8, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent"
        />
        <span className="relative">{label}</span>
        <motion.span
          animate={{ x: [0, 2.5, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 2.2, ease: 'easeInOut' }}
          className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5 ${chipClass}`}
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </motion.span>
      </Link>
    </motion.div>
  );
}
