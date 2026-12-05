'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AdminPaginationProps {
  page: number;
  pageCount: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  showWhenSinglePage?: boolean;
}

export function AdminPagination({
  page,
  pageCount,
  totalItems,
  pageSize,
  onPageChange,
  showWhenSinglePage = false,
}: AdminPaginationProps) {
  if ((!showWhenSinglePage && pageCount <= 1) || totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[#946B4A]">
        Showing <span className="font-semibold text-[#472807]">{start}–{end}</span> of{' '}
        <span className="font-semibold text-[#472807]">{totalItems}</span>
      </p>
      <div className="flex items-center justify-between gap-1 sm:justify-end">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          aria-label="Previous page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3BE9E] text-[#472807] transition hover:border-[#7A2326] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex max-w-[min(60vw,420px)] items-center gap-1 overflow-x-auto px-1">
          {pages.map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              onClick={() => onPageChange(pageNumber)}
              aria-current={pageNumber === page ? 'page' : undefined}
              className={`h-8 min-w-8 rounded-lg px-2 font-semibold transition ${
                pageNumber === page
                  ? 'bg-[#7A2326] text-[#FFFDF9]'
                  : 'border border-[#E3BE9E] text-[#472807] hover:border-[#7A2326]'
              }`}
            >
              {pageNumber}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(pageCount, page + 1))}
          disabled={page === pageCount}
          aria-label="Next page"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3BE9E] text-[#472807] transition hover:border-[#7A2326] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
