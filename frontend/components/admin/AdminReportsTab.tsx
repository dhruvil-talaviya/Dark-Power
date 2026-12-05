'use client';

import { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  IndianRupee,
  CalendarDays,
  Package,
  Layers,
  TicketPercent,
  ClipboardCheck,
  RefreshCw,
} from 'lucide-react';
import { apiDownload, apiFetch, formatINR } from '@/lib/api';
import { useAdminToast } from './AdminToastContext';

interface PeriodSummary {
  revenue: number;
  orders: number;
}

interface ReportsData {
  salesSummary: {
    daily: PeriodSummary;
    weekly: PeriodSummary;
    monthly: PeriodSummary;
    annual: PeriodSummary;
  };
  revenueByProduct: Array<{
    _id: string;
    productName: string;
    unitsSold: number;
    revenue: number;
  }>;
  revenueByCategory: Array<{
    _id: string;
    categoryName: string;
    unitsSold: number;
    revenue: number;
  }>;
  ordersByStatus: Array<{
    _id: string;
    count: number;
    amount: number;
  }>;
  couponPerformance: Array<{
    _id: string;
    code: string;
    discountType: string;
    discountValue: number;
    usedCount: number;
    totalDiscountGiven: number;
    isActive: boolean;
  }>;
}

export function AdminReportsTab() {
  const { showToast } = useAdminToast();
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<ReportsData>('/admin/reports', { isAdmin: true });
      setData(res);
    } catch (err) {
      showToast((err as Error).message || 'Could not load sales reports.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const exportReport = async (format: 'csv' | 'xlsx', filename: string) => {
    try {
      await apiDownload(`/admin/reports/export?format=${format}`, {
        isAdmin: true,
        filename,
      });
    } catch (err) {
      showToast((err as Error).message || 'Could not export the report.', 'error');
    }
  };

  const periodCards = data
    ? [
        {
          label: 'Today',
          revenue: data.salesSummary.daily.revenue,
          orders: data.salesSummary.daily.orders,
        },
        {
          label: 'Past 7 Days',
          revenue: data.salesSummary.weekly.revenue,
          orders: data.salesSummary.weekly.orders,
        },
        {
          label: 'This Month',
          revenue: data.salesSummary.monthly.revenue,
          orders: data.salesSummary.monthly.orders,
        },
        {
          label: 'This Year',
          revenue: data.salesSummary.annual.revenue,
          orders: data.salesSummary.annual.orders,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326] shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl text-[#472807] font-semibold">
                Sales & Accounting Reports
              </h2>
              <p className="text-xs text-[#946B4A] mt-0.5">
                Review period revenue, best-selling chocolate flavours, coupon savings, and export spreadsheet statements.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchReports}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-4 py-2 text-xs font-semibold text-[#472807] transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => exportReport('csv', 'maison-tamra-sales-report.csv')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] px-4 py-2 text-xs font-semibold text-[#472807] transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => exportReport('xlsx', 'maison-tamra-sales-report.xlsx')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] px-4 py-2 text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>

      {loading || !data ? (
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-10 text-center text-xs text-[#946B4A]">
          Preparing sales breakdown...
        </div>
      ) : (
        <>
          {/* Period Revenue Cards (2x2 on phones) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {periodCards.map((card) => (
              <div
                key={card.label}
                className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-3.5 sm:p-5 shadow-sm flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-[#7A2326] shrink-0" />
                    <span className="truncate">{card.label}</span>
                  </p>
                  <p className="font-serif text-xl sm:text-2xl font-semibold text-[#472807] mt-1 truncate">
                    {formatINR(card.revenue)}
                  </p>
                  <p className="text-[11px] text-[#946B4A] mt-0.5">
                    {card.orders} {card.orders === 1 ? 'order' : 'orders'}
                  </p>
                </div>
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FFDEC1] text-[#7A2326] flex items-center justify-center shrink-0">
                  <IndianRupee className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>

          {/* Product & Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-[#E3BE9E] pb-3">
                <div className="p-2 rounded-xl bg-[#FFDEC1] text-[#7A2326]">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#472807]">
                    Revenue by Chocolate Product
                  </h3>
                  <p className="text-[11px] text-[#946B4A]">Top-performing flavours and boxes</p>
                </div>
              </div>
              {data.revenueByProduct.length === 0 ? (
                <p className="text-xs text-[#946B4A]">No product sales recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.revenueByProduct.map((p) => (
                    <div
                      key={p._id}
                      className="flex items-center justify-between rounded-xl bg-[#FFF5EC]/70 border border-[#E3BE9E]/70 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#472807]">{p.productName}</p>
                        <p className="text-[#946B4A]">{p.unitsSold} units sold</p>
                      </div>
                      <span className="font-bold text-[#472807]">{formatINR(p.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-[#E3BE9E] pb-3">
                <div className="p-2 rounded-xl bg-[#FFDEC1] text-[#7A2326]">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#472807]">
                    Revenue by Collection
                  </h3>
                  <p className="text-[11px] text-[#946B4A]">Performance across product categories</p>
                </div>
              </div>
              {data.revenueByCategory.length === 0 ? (
                <p className="text-xs text-[#946B4A]">No collection sales recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.revenueByCategory.map((c) => (
                    <div
                      key={c._id}
                      className="flex items-center justify-between rounded-xl bg-[#FFF5EC]/70 border border-[#E3BE9E]/70 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#472807]">{c.categoryName}</p>
                        <p className="text-[#946B4A]">{c.unitsSold} units sold</p>
                      </div>
                      <span className="font-bold text-[#472807]">{formatINR(c.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Orders by Status & Coupon Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-[#E3BE9E] pb-3">
                <div className="p-2 rounded-xl bg-[#FFDEC1] text-[#7A2326]">
                  <ClipboardCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#472807]">
                    Orders by Fulfillment Stage
                  </h3>
                  <p className="text-[11px] text-[#946B4A]">Breakdown of order volume and value</p>
                </div>
              </div>
              {data.ordersByStatus.length === 0 ? (
                <p className="text-xs text-[#946B4A]">No order stage summary available yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.ordersByStatus.map((s) => (
                    <div
                      key={s._id}
                      className="flex items-center justify-between rounded-xl bg-[#FFF5EC]/70 border border-[#E3BE9E]/70 px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#472807]">{s._id}</span>
                      <span className="text-[#946B4A]">
                        {s.count} orders • <strong className="text-[#472807]">{formatINR(s.amount)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-[#E3BE9E] pb-3">
                <div className="p-2 rounded-xl bg-[#FFDEC1] text-[#7A2326]">
                  <TicketPercent className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#472807]">
                    Promo Coupon Impact
                  </h3>
                  <p className="text-[11px] text-[#946B4A]">Redemptions and total discount issued</p>
                </div>
              </div>
              {data.couponPerformance.length === 0 ? (
                <p className="text-xs text-[#946B4A]">No coupons configured yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.couponPerformance.map((cp) => (
                    <div
                      key={cp._id}
                      className="flex items-center justify-between rounded-xl bg-[#FFF5EC]/70 border border-[#E3BE9E]/70 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#472807] tracking-wider">{cp.code}</span>
                        <span className="text-[#946B4A] ml-2">
                          ({cp.usedCount || 0} redemptions)
                        </span>
                      </div>
                      <span className="font-semibold text-[#7A2326]">
                        {formatINR(cp.totalDiscountGiven || 0)} saved
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
