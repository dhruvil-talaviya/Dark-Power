'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  HelpCircle,
  MessageCircle,
  RefreshCcw,
  Search,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { FAQ } from '@/types';
import { AnimatedLuxuryButton } from '@/components/ui/AnimatedLuxuryButton';

export function FaqsClient({ initialFaqs }: { initialFaqs: FAQ[] }) {
  const { settings } = useStore();
  const [faqs, setFaqs] = useState<FAQ[]>(initialFaqs);
  const [loading, setLoading] = useState(initialFaqs.length === 0);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const [openIds, setOpenIds] = useState<string[]>(() =>
    initialFaqs[0]?._id ? [initialFaqs[0]._id] : []
  );

  const waNum = (settings?.storefrontControls?.whatsappOrderNumber || '919800000000').replace(
    /[^0-9]/g,
    ''
  );

  const fetchFaqsClient = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await apiFetch<{ data?: FAQ[] }>('/faqs', { cache: 'no-store' });
      const items = res.data || [];
      setFaqs(items);
      if (items[0]?._id) {
        setOpenIds((prev) => (prev.length > 0 ? prev : [items[0]._id]));
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialFaqs.length === 0) {
      void fetchFaqsClient();
    }
  }, [initialFaqs.length, fetchFaqsClient]);

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
    );
  }, [faqs, search]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allExpanded =
    filteredFaqs.length > 0 && filteredFaqs.every((f) => openIds.includes(f._id));

  const handleToggleAll = () => {
    if (allExpanded) {
      setOpenIds([]);
    } else {
      setOpenIds(filteredFaqs.map((f) => f._id));
    }
  };

  return (
    <div className="bg-[#FFDEC1] text-[#472807]">
      {/* Header Section */}
      <section className="bg-[#FFFDF9] border-b border-[#E3BE9E]">
        <div className="luxury-container py-9 sm:py-14 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-center space-y-2.5 sm:space-y-3"
          >
            <p className="text-xs sm:text-sm tracking-wide text-[#946B4A] font-semibold">
              Care &amp; Support
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl text-[#472807] leading-tight">
              Frequently Asked Questions
            </h1>
            <p className="text-xs sm:text-base text-[#946B4A] max-w-xl mx-auto leading-relaxed">
              Quick answers about Dark Power flavours, box sizes, storage, and chilled All-India delivery.
            </p>
          </motion.div>

          {/* Search & Expand/Collapse Controls */}
          {faqs.length > 1 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-2xl mx-auto"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#946B4A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search a question (e.g. flavours, box size, storage)..."
                  className="w-full pl-10 pr-9 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-full text-xs sm:text-sm text-[#472807] placeholder-[#946B4A]/70 focus:outline-none focus:border-[#7A2326]"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#946B4A] hover:text-[#7A2326]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleToggleAll}
                className="px-4 py-2.5 rounded-full border border-[#E3BE9E] bg-[#FFFDF9] text-xs font-semibold text-[#7A2326] hover:border-[#7A2326] hover:bg-[#FFDEC1]/30 transition-colors shrink-0 whitespace-nowrap"
              >
                {allExpanded ? 'Collapse All' : 'Expand All'}
              </button>
            </motion.div>
          )}
        </div>
      </section>

      {/* Accordion List */}
      <section className="luxury-container py-8 sm:py-14 max-w-3xl space-y-6 sm:space-y-8">
        {loading ? (
          <div className="space-y-3 sm:space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-20 rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9]/70 animate-pulse"
              />
            ))}
          </div>
        ) : loadError && faqs.length === 0 ? (
          <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-8 sm:p-10 text-center space-y-4">
            <HelpCircle className="w-8 h-8 text-[#7A2326] mx-auto" />
            <h2 className="font-serif text-2xl text-[#472807]">Unable to Load Questions</h2>
            <p className="text-xs sm:text-sm text-[#946B4A]">
              Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => void fetchFaqsClient()}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm font-semibold hover:bg-[#472807] transition-colors"
            >
              <RefreshCcw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        ) : filteredFaqs.length === 0 ? (
          <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-8 sm:p-10 text-center space-y-3">
            <HelpCircle className="w-7 h-7 text-[#946B4A] mx-auto" />
            <h2 className="font-serif text-xl sm:text-2xl text-[#472807]">
              No matching questions found
            </h2>
            <p className="text-xs sm:text-sm text-[#946B4A]">
              Try searching with another word or clear the search filter.
            </p>
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="px-5 py-2 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs font-semibold hover:bg-[#472807] transition-colors"
              >
                Show All Questions
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {filteredFaqs.map((faq, idx) => {
              const isOpen = openIds.includes(faq._id);
              const panelId = `faq-panel-${faq._id}`;
              return (
                <motion.article
                  key={faq._id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.38,
                    delay: Math.min(idx * 0.05, 0.25),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`rounded-2xl border bg-[#FFFDF9] transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? 'border-[#7A2326]/55 shadow-[0_12px_28px_rgba(71,40,7,0.08)]'
                      : 'border-[#E3BE9E] shadow-[0_4px_14px_rgba(71,40,7,0.03)] hover:border-[#946B4A]/70'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleItem(faq._id)}
                    className="w-full flex items-center justify-between gap-3 sm:gap-4 px-4 py-4 sm:px-6 sm:py-5 text-left"
                  >
                    <span className="font-serif text-base sm:text-xl text-[#472807] leading-snug">
                      {faq.question}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.24, ease: 'easeOut' }}
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isOpen
                          ? 'bg-[#7A2326] text-[#FFFDF9]'
                          : 'bg-[#FFDEC1]/60 text-[#472807]'
                      }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-0 sm:px-6 sm:pb-5">
                          <div className="border-t border-[#FFDEC1] pt-3 sm:pt-3.5 text-xs sm:text-sm text-[#946B4A] leading-relaxed whitespace-pre-line">
                            {faq.answer}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* Helpful Support Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl sm:rounded-3xl bg-[#7A2326] text-[#FFFDF9] p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 shadow-[0_12px_30px_rgba(71,40,7,0.1)]"
        >
          <div className="space-y-1">
            <h2 className="font-serif text-xl sm:text-2xl text-[#FFFDF9]">
              Still have a question?
            </h2>
            <p className="text-xs sm:text-sm text-[#FFDEC1]/85 max-w-md leading-relaxed">
              Reach out to our team for flavour advice, gift orders, or delivery updates across All India.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <a
              href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                'Hi Dark Power, I have a question about your chocolate dates.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#D9AE61]/70 text-xs sm:text-sm font-semibold text-[#FBF8F1] hover:bg-[#D9AE61] hover:text-[#29150F] transition-colors"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Us
            </a>
            <AnimatedLuxuryButton
              href="/contact"
              label="Contact Us"
              variant="ivory"
              size="sm"
              fullWidthOnMobile
            />
          </div>
        </motion.div>
      </section>
    </div>
  );
}
