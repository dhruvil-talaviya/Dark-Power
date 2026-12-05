'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, ListPlus, Mail, MessageCircle, Phone, RefreshCw, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAdminToast } from './AdminToastContext';
import { AdminPagination } from './AdminPagination';
import { InquirySubjectsEditor } from './InquirySubjectsEditor';

interface InquiryMetadata {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
}

interface InquiryRecord {
  _id: string;
  title: string;
  message: string;
  eventType: string;
  isRead: boolean;
  createdAt: string;
  metadata?: InquiryMetadata;
}

type InquiryFilter = 'all' | 'unread' | 'read';

function formatInquiryDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatWhatsAppNumber(phone?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return null;
}

export function AdminInquiriesTab({
  onUnreadCountChange,
}: {
  onUnreadCountChange?: (count: number) => void;
}) {
  const { showToast } = useAdminToast();
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<InquiryFilter>('all');
  const [page, setPage] = useState(1);
  const [showDropdownEditor, setShowDropdownEditor] = useState(false);
  const pageSize = 6;

  const loadInquiries = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const response = await apiFetch<{ inquiries: InquiryRecord[]; unreadCount: number }>('/admin/inquiries', {
          isAdmin: true,
        });
        setInquiries(response.inquiries || []);
        onUnreadCountChange?.(response.unreadCount || 0);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not load inquiries.', 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onUnreadCountChange, showToast]
  );

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  useEffect(() => {
    setPage(1);
  }, [filter, query]);

  const visibleInquiries = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return inquiries.filter((inquiry) => {
      const metadata = inquiry.metadata || {};
      const matchesFilter =
        filter === 'all' || (filter === 'unread' && !inquiry.isRead) || (filter === 'read' && inquiry.isRead);
      const searchableText = [
        inquiry.title,
        inquiry.message,
        metadata.name,
        metadata.email,
        metadata.phone,
        metadata.subject,
        metadata.message,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return matchesFilter && (!normalizedQuery || searchableText.includes(normalizedQuery));
    });
  }, [filter, inquiries, query]);

  const unreadCount = inquiries.filter((inquiry) => !inquiry.isRead).length;
  const pageCount = Math.max(1, Math.ceil(visibleInquiries.length / pageSize));
  const pagedInquiries = visibleInquiries.slice((page - 1) * pageSize, page * pageSize);

  const handleMarkRead = async (inquiry: InquiryRecord) => {
    if (inquiry.isRead) return;
    setMarkingId(inquiry._id);
    try {
      await apiFetch(`/admin/inquiries/${inquiry._id}/read`, {
        method: 'PATCH',
        isAdmin: true,
      });
      setInquiries((previous) =>
        previous.map((item) => (item._id === inquiry._id ? { ...item, isRead: true } : item))
      );
      onUnreadCountChange?.(Math.max(0, unreadCount - 1));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not mark inquiry as read.', 'error');
    } finally {
      setMarkingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#946B4A]">
            Concierge inbox
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#472807]">Customer Inquiries</h1>
          <p className="mt-1 text-xs text-[#946B4A]">
            Every message sent from the Contact page appears here with its customer details.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDropdownEditor((prev) => !prev)}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E3BE9E] bg-[#FFFDF9] px-4 py-2.5 text-xs font-semibold text-[#7A2326] transition hover:border-[#7A2326]"
          >
            <ListPlus className="h-3.5 w-3.5" />
            {showDropdownEditor ? 'Hide Enquire Dropdown' : 'Edit Enquire Dropdown'}
          </button>
          <button
            type="button"
            onClick={() => void loadInquiries(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E3BE9E] bg-[#FFFDF9] px-4 py-2.5 text-xs font-semibold text-[#472807] transition hover:border-[#7A2326] disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh Inquiries'}
          </button>
        </div>
      </div>

      {showDropdownEditor && <InquirySubjectsEditor standalone />}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#946B4A]">Total</p>
          <p className="mt-1 font-serif text-2xl text-[#472807]">{inquiries.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#946B4A]">Unread</p>
          <p className="mt-1 font-serif text-2xl text-[#7A2326]">{unreadCount}</p>
        </div>
        <div className="col-span-2 rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-4 sm:col-span-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#946B4A]">Showing</p>
          <p className="mt-1 font-serif text-2xl text-[#472807]">{visibleInquiries.length}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-4 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#946B4A]" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email, subject or message"
            className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 py-2.5 pl-9 pr-3 text-sm text-[#472807] focus:border-[#7A2326] focus:outline-none"
          />
        </label>
        <div className="flex shrink-0 rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 p-1">
          {(['all', 'unread', 'read'] as InquiryFilter[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                filter === option ? 'bg-[#7A2326] text-[#FFFDF9]' : 'text-[#946B4A] hover:text-[#472807]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-10 text-center text-sm text-[#946B4A]">
          Loading customer inquiries...
        </div>
      ) : visibleInquiries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E3BE9E] bg-[#FFFDF9] p-10 text-center">
          <MessageCircle className="mx-auto h-8 w-8 text-[#B87942]" />
          <p className="mt-3 font-serif text-xl text-[#472807]">No inquiries found</p>
          <p className="mt-1 text-xs text-[#946B4A]">
            New Contact page messages will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pagedInquiries.map((inquiry) => {
            const metadata = inquiry.metadata || {};
            const subject = metadata.subject || inquiry.title.replace(/^New Concierge Inquiry:\s*/i, '');
            const message = metadata.message || inquiry.message;
            const rawPhone =
              metadata.phone ||
              inquiry.message.match(/(?:\+?91[\s-]?)?[6-9]\d{9}/)?.[0];
            const whatsappPhone = formatWhatsAppNumber(rawPhone);
            const whatsappHref = whatsappPhone
              ? `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(
                  `Hi ${metadata.name || 'there'}, thank you for contacting Dark Power regarding "${subject}". `
                )}`
              : null;
            return (
              <article
                key={inquiry._id}
                className={`rounded-2xl border bg-[#FFFDF9] p-4 shadow-sm sm:p-5 ${
                  inquiry.isRead ? 'border-[#E3BE9E]' : 'border-[#D9AE61] ring-1 ring-[#D9AE61]/20'
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!inquiry.isRead && (
                        <span className="rounded-full bg-[#7A2326] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#FFFDF9]">
                          New
                        </span>
                      )}
                      <h2 className="font-serif text-xl text-[#472807]">{subject}</h2>
                    </div>
                    <p className="mt-1 text-[11px] text-[#946B4A]">{formatInquiryDate(inquiry.createdAt)}</p>
                    <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#472807]">
                      {message}
                    </p>
                  </div>

                  <div className="w-full shrink-0 space-y-2 rounded-xl border border-[#E3BE9E] bg-[#FFDEC1]/25 p-3 text-xs lg:max-w-xs">
                    <p className="font-semibold text-[#472807]">{metadata.name || 'Customer'}</p>
                    {metadata.email && (
                      <a href={`mailto:${metadata.email}`} className="flex min-w-0 items-center gap-2 break-all text-[#7A2326] hover:underline">
                        <Mail className="h-3.5 w-3.5 shrink-0" /> {metadata.email}
                      </a>
                    )}
                    {rawPhone && (
                      <a href={`tel:${rawPhone}`} className="flex items-center gap-2 text-[#7A2326] hover:underline">
                        <Phone className="h-3.5 w-3.5 shrink-0" /> {rawPhone}
                      </a>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#FFDEC1] pt-3">
                  {metadata.email && (
                    <a
                      href={`mailto:${metadata.email}?subject=${encodeURIComponent(`Re: ${subject}`)}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#7A2326] px-3.5 py-2 text-xs font-semibold text-[#FFFDF9] transition hover:bg-[#472807]"
                    >
                      <Mail className="h-3.5 w-3.5" /> Reply by Email
                    </a>
                  )}
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1F6B43] px-3.5 py-2 text-xs font-semibold text-[#FFFDF9] transition hover:bg-[#175032]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Message on WhatsApp
                    </a>
                  )}
                  {rawPhone && (
                    <a
                      href={`tel:${rawPhone}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E3BE9E] px-3.5 py-2 text-xs font-semibold text-[#472807] transition hover:border-[#7A2326]"
                    >
                      <Phone className="h-3.5 w-3.5" /> Call Customer
                    </a>
                  )}
                  {!inquiry.isRead && (
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(inquiry)}
                      disabled={markingId === inquiry._id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E3BE9E] px-3.5 py-2 text-xs font-semibold text-[#472807] transition hover:border-[#7A2326] disabled:cursor-wait disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {markingId === inquiry._id ? 'Saving...' : 'Mark Read'}
                    </button>
                  )}
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-[#946B4A]">
                    <ExternalLink className="h-3.5 w-3.5" /> Contact form
                  </span>
                </div>
              </article>
            );
          })}
          <AdminPagination
            page={page}
            pageCount={pageCount}
            totalItems={visibleInquiries.length}
            pageSize={pageSize}
            onPageChange={setPage}
            showWhenSinglePage
          />
        </div>
      )}
    </div>
  );
}
