'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ListPlus, Plus, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { notifyStorefrontSettingsUpdated } from '@/lib/storefrontSync';
import { WebsiteSettings } from '@/types';
import { useAdminToast } from './AdminToastContext';

export const DEFAULT_INQUIRY_SUBJECTS = [
  'Order & Delivery Concierge',
  'Vanilla / Mango / Rose Tasting Inquiry',
  'Bulk Tasting Orders',
  'Corporate & Festive Gifting',
  'Press & Media',
];

interface InquirySubjectsEditorProps {
  /** Optional controlled list when embedded inside Website CMS state */
  subjects?: string[];
  onChange?: (next: string[]) => void;
  /** When standalone (e.g. inside Customer Inquiries tab), loads and saves directly */
  standalone?: boolean;
}

export function InquirySubjectsEditor({
  subjects,
  onChange,
  standalone = false,
}: InquirySubjectsEditorProps) {
  const { showToast } = useAdminToast();
  const [localSubjects, setLocalSubjects] = useState<string[]>(DEFAULT_INQUIRY_SUBJECTS);
  const [newOption, setNewOption] = useState('');
  const [loading, setLoading] = useState(standalone);
  const [saving, setSaving] = useState(false);

  const items = onChange && subjects ? subjects : localSubjects;

  useEffect(() => {
    if (!standalone) return;
    let active = true;
    (async () => {
      try {
        const res = await apiFetch<{ settings: WebsiteSettings }>('/admin/cms', { isAdmin: true });
        if (!active) return;
        const saved = (res.settings?.inquirySubjects || []).map((s) => s.trim()).filter(Boolean);
        setLocalSubjects(saved.length > 0 ? saved : DEFAULT_INQUIRY_SUBJECTS);
      } catch (err) {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Could not load Enquire dropdown options.', 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [standalone, showToast]);

  const updateList = (next: string[]) => {
    if (onChange) onChange(next);
    else setLocalSubjects(next);
  };

  const handleAddOption = () => {
    const trimmed = newOption.trim();
    if (!trimmed) return;
    if (items.some((item) => item.trim().toLowerCase() === trimmed.toLowerCase())) {
      showToast('That dropdown option already exists.', 'error');
      return;
    }
    updateList([...items, trimmed]);
    setNewOption('');
  };

  const handleMove = (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    updateList(copy);
  };

  const handleSave = async () => {
    const cleaned = items.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) {
      showToast('Keep at least one option in the Enquire dropdown.', 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await apiFetch<WebsiteSettings>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ inquirySubjects: cleaned }),
        isAdmin: true,
      });
      notifyStorefrontSettingsUpdated(updated);
      updateList(cleaned);
      showToast('Enquire page dropdown updated live.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save dropdown options.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-5 sm:p-6 space-y-4 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FFDEC1] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326] shrink-0">
            <ListPlus className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-lg sm:text-xl text-[#472807]">
              Enquire Page Dropdown Options
            </h2>
            <p className="text-xs text-[#946B4A]">
              Customize the inquiry subject dropdown choices displayed on your Contact / Enquire page.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save Enquire Dropdown'}
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-[#946B4A]">Loading dropdown options...</p>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={120}
              value={newOption}
              onChange={(e) => setNewOption(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddOption();
                }
              }}
              placeholder="Add new option (e.g. Wedding Favours & Hampers)"
              className="flex-1 min-w-0 px-3.5 py-2.5 bg-[#FFF5EC]/60 border border-[#E3BE9E] rounded-xl text-sm text-[#472807] focus:border-[#7A2326] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddOption}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] text-[#472807] rounded-xl text-xs font-semibold hover:bg-[#E3BE9E]/50 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add Option
            </button>
          </div>

          <div className="space-y-2">
            {items.map((option, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-xl border border-[#E3BE9E] bg-[#FFDEC1]/20 p-2 sm:p-2.5"
              >
                <span className="w-6 text-center text-[11px] font-semibold text-[#946B4A] shrink-0">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  maxLength={120}
                  value={option}
                  onChange={(e) => {
                    const copy = [...items];
                    copy[idx] = e.target.value;
                    updateList(copy);
                  }}
                  className="flex-1 min-w-0 px-3 py-1.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-sm text-[#472807] focus:border-[#7A2326] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move option up"
                  className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-[#472807] disabled:opacity-40"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === items.length - 1}
                  aria-label="Move option down"
                  className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-[#472807] disabled:opacity-40"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (items.length <= 1) {
                      showToast('Keep at least one option in the Enquire dropdown.', 'error');
                      return;
                    }
                    updateList(items.filter((_, i) => i !== idx));
                  }}
                  aria-label="Delete option"
                  className="p-1.5 rounded-lg text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
