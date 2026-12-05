'use client';

import { useEffect, useState } from 'react';
import {
  TicketPercent,
  PlusCircle,
  Trash2,
  CheckCircle2,
  PauseCircle,
  Calendar,
  Tag,
  IndianRupee,
  Hash,
  Sparkles,
} from 'lucide-react';
import { apiFetch, formatINR } from '@/lib/api';
import { useAdminToast } from './AdminToastContext';
import { AdminPagination } from './AdminPagination';
import { LuxurySelect } from '@/components/ui/LuxurySelect';

interface CouponRecord {
  _id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderValue?: number;
  maxDiscountAmount?: number;
  expiresAt?: string;
  usageLimit?: number;
  usedCount?: number;
  description?: string;
  firstOrderOnly?: boolean;
  isActive: boolean;
}

const DISCOUNT_TYPE_OPTIONS = [
  { value: 'percentage', label: 'Percentage Off (%)' },
  { value: 'fixed', label: 'Fixed Rupee Discount (₹)' },
];

function getDefaultExpiryDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 90);
  return d.toISOString().split('T')[0];
}

export function AdminCouponsTab() {
  const { showToast } = useAdminToast();
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderValue, setMinOrderValue] = useState('999');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('500');
  const [expiresAt, setExpiresAt] = useState(getDefaultExpiryDate);
  const [usageLimit, setUsageLimit] = useState('250');
  const [description, setDescription] = useState('');
  const [firstOrderOnly, setFirstOrderOnly] = useState(false);

  const fetchCoupons = async () => {
    setLoading(true);
    setPage(1);
    try {
      const res = await apiFetch<{ coupons: CouponRecord[] }>('/admin/coupons', { isAdmin: true });
      setCoupons(res.coupons || []);
    } catch (err) {
      showToast((err as Error).message || 'Could not load promo codes.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const pageCount = Math.max(1, Math.ceil(coupons.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedCoupons = coupons.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      showToast('Please enter a coupon code such as DARKPOWER10.', 'error');
      return;
    }
    if (!expiresAt) {
      showToast('Please pick an expiry date for the coupon.', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/admin/coupons', {
        method: 'POST',
        isAdmin: true,
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          discountValue: Number(discountValue) || 1,
          minOrderValue: Number(minOrderValue) || 0,
          maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : undefined,
          expiresAt,
          usageLimit: usageLimit ? Number(usageLimit) : undefined,
          description: description.trim(),
          firstOrderOnly,
        }),
      });
      showToast(`Promo code ${code.trim().toUpperCase()} created.`, 'success');
      setCode('');
      setDescription('');
      setFirstOrderOnly(false);
      fetchCoupons();
    } catch (err) {
      showToast((err as Error).message || 'Failed to create promo code.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (coupon: CouponRecord) => {
    try {
      await apiFetch(`/admin/coupons/${coupon._id}`, {
        method: 'PUT',
        isAdmin: true,
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      showToast(
        coupon.isActive ? `${coupon.code} paused.` : `${coupon.code} activated.`,
        'success'
      );
      fetchCoupons();
    } catch (err) {
      showToast((err as Error).message || 'Could not update promo code.', 'error');
    }
  };

  const handleDelete = async (coupon: CouponRecord) => {
    try {
      await apiFetch(`/admin/coupons/${coupon._id}`, {
        method: 'DELETE',
        isAdmin: true,
      });
      showToast(`${coupon.code} deleted.`, 'success');
      fetchCoupons();
    } catch (err) {
      showToast((err as Error).message || 'Could not delete promo code.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm space-y-5"
      >
        <div className="flex items-start gap-3 pb-4 border-b border-[#E3BE9E]">
          <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326] shrink-0">
            <TicketPercent className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-xl sm:text-2xl text-[#472807] font-semibold">
              Create Promo & Festival Coupon
            </h2>
            <p className="text-xs text-[#946B4A] mt-0.5">
              Set up discount codes customers can apply during checkout (for seasonal offers, Diwali gifting, or first-time orders).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <Tag className="w-3.5 h-3.5 text-[#7A2326]" />
              Coupon Code
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g., DARKPOWER10"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm font-semibold text-[#472807] uppercase focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#7A2326]" />
              Discount Format
            </label>
            <LuxurySelect
              variant="field"
              value={discountType}
              onChange={(val) => setDiscountType(val as 'percentage' | 'fixed')}
              options={DISCOUNT_TYPE_OPTIONS}
              ariaLabel="Discount type"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-[#7A2326]" />
              Discount Value ({discountType === 'percentage' ? '%' : '₹'})
            </label>
            <input
              type="number"
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-[#7A2326]" />
              Minimum Order Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderValue}
              onChange={(e) => setMinOrderValue(e.target.value)}
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-[#7A2326]" />
              Maximum Discount Cap (₹)
            </label>
            <input
              type="number"
              min={0}
              value={maxDiscountAmount}
              onChange={(e) => setMaxDiscountAmount(e.target.value)}
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <Hash className="w-3.5 h-3.5 text-[#7A2326]" />
              Total Usage Limit
            </label>
            <input
              type="number"
              min={1}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#7A2326]" />
              Expiry Date
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              Offer Description (Shown internally & at checkout)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Flat 10% off festive tasting orders above ₹999"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#472807] cursor-pointer">
            <input
              type="checkbox"
              checked={firstOrderOnly}
              onChange={(e) => setFirstOrderOnly(e.target.checked)}
              className="h-4 w-4 rounded accent-[#7A2326]"
            />
            Restrict this coupon to first-time buyers only
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] px-6 py-2.5 text-xs sm:text-sm font-semibold tracking-wide transition disabled:opacity-50"
          >
            <PlusCircle className="w-4 h-4" />
            {saving ? 'Creating Coupon...' : 'Create Promo Code'}
          </button>
        </div>
      </form>

      {/* Mobile Coupons List */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 text-center text-xs text-[#946B4A]">
            Loading promo codes...
          </div>
        ) : coupons.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 text-center text-xs text-[#946B4A]">
            No coupons created yet. Use the form above to add one.
          </div>
        ) : (
          pagedCoupons.map((c) => (
            <div
              key={`mob-${c._id}`}
              className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFDEC1] px-2.5 py-1 text-xs font-bold tracking-wider text-[#472807]">
                    <Tag className="w-3 h-3 text-[#7A2326]" />
                    {c.code}
                  </span>
                  <p className="text-sm font-semibold text-[#472807] mt-1.5">
                    {c.discountType === 'percentage'
                      ? `${c.discountValue}% Off`
                      : `${formatINR(c.discountValue)} Off`}
                  </p>
                </div>
                {c.isActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFDEC1] border border-[#946B4A]/30 px-2.5 py-0.5 text-[10px] font-semibold text-[#472807]">
                    <CheckCircle2 className="w-3 h-3 text-[#7A2326]" /> Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF5EC] border border-[#E3BE9E] px-2.5 py-0.5 text-[10px] font-semibold text-[#946B4A]">
                    <PauseCircle className="w-3 h-3" /> Paused
                  </span>
                )}
              </div>
              {c.description && <p className="text-xs text-[#946B4A]">{c.description}</p>}
              <div className="flex items-center justify-between pt-2 border-t border-[#E3BE9E]/60 text-xs">
                <span className="text-[#946B4A]">
                  Used {c.usedCount || 0} / {c.usageLimit || '∞'}
                </span>
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(c)}
                    className="rounded-full border border-[#E3BE9E] bg-[#FFF5EC] px-3 py-1 text-xs font-semibold text-[#472807]"
                  >
                    {c.isActive ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    className="rounded-full border border-[#7A2326]/30 px-3 py-1 text-xs font-semibold text-[#7A2326]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Coupons Table */}
      <div className="hidden md:block bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-[#E3BE9E] bg-[#FFF5EC]/60 flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-[#472807]">
            Configured Coupons ({coupons.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FFF5EC] border-b border-[#E3BE9E] text-[11px] font-semibold uppercase tracking-wider text-[#946B4A]">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Discount Offer</th>
                <th className="py-3.5 px-4">Rules & Limits</th>
                <th className="py-3.5 px-4">Usage</th>
                <th className="py-3.5 px-4">State</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3BE9E]/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#946B4A]">
                    Loading promo codes...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#946B4A]">
                    No coupons created yet. Use the form above to add one.
                  </td>
                </tr>
              ) : (
                pagedCoupons.map((c) => (
                  <tr key={c._id} className="hover:bg-[#FFF5EC]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFDEC1] px-2.5 py-1 text-xs font-bold tracking-wider text-[#472807]">
                        <Tag className="w-3 h-3 text-[#7A2326]" />
                        {c.code}
                      </span>
                      {c.description && (
                        <p className="text-[11px] text-[#946B4A] mt-1 max-w-xs">{c.description}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#472807]">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}% Off`
                        : `${formatINR(c.discountValue)} Off`}
                      {c.maxDiscountAmount ? (
                        <span className="block text-[11px] font-normal text-[#946B4A]">
                          Up to {formatINR(c.maxDiscountAmount)}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#472807] space-y-0.5">
                      <p>Min order: {formatINR(c.minOrderValue || 0)}</p>
                      {c.expiresAt && (
                        <p className="text-[#946B4A]">
                          Expires: {new Date(c.expiresAt).toLocaleDateString('en-IN')}
                        </p>
                      )}
                      {c.firstOrderOnly && (
                        <span className="inline-block rounded-full bg-[#F8EAE1] px-2 py-0.5 text-[10px] font-semibold text-[#7A2326]">
                          First Order Only
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-[#472807]">
                      {c.usedCount || 0} / {c.usageLimit || '∞'}
                    </td>
                    <td className="py-3.5 px-4">
                      {c.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFDEC1] border border-[#946B4A]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#472807]">
                          <CheckCircle2 className="w-3 h-3 text-[#7A2326]" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF5EC] border border-[#E3BE9E] px-2.5 py-0.5 text-[11px] font-semibold text-[#946B4A]">
                          <PauseCircle className="w-3 h-3" />
                          Paused
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(c)}
                          className="rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-3 py-1.5 text-xs font-semibold text-[#472807] transition"
                        >
                          {c.isActive ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#7A2326]/30 hover:bg-[#FF8AA2]/20 px-3 py-1.5 text-xs font-semibold text-[#7A2326] transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AdminPagination
        page={safePage}
        pageCount={pageCount}
        totalItems={coupons.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </div>
  );
}
