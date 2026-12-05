'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch, formatINR } from '@/lib/api';

interface OverviewData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
  };
  lowStockProducts: Array<{
    _id: string;
    sku: string;
    label: string;
    stock: number;
    lowStockThreshold: number;
    product?: { name: string };
  }>;
  recentOrders: Array<{
    _id: string;
    orderNumber: string;
    customerName: string;
    orderStatus: string;
    paymentStatus: string;
    pricing: { totalAmount: number };
    createdAt: string;
  }>;
  monthlyRevenueChart: Array<{ label: string; revenue: number; orders: number }>;
  salesChart: Array<{ date: string; sales: number; orders: number }>;
  bestSellers: Array<{
    _id: string;
    name: string;
    basePrice: number;
    discountPrice?: number;
    salesCount: number;
  }>;
}

export function AdminOverviewTab() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<OverviewData>('/admin/overview', { isAdmin: true })
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-8 text-sm text-[#946B4A] bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl">
        Loading store overview &amp; inventory metrics...
      </div>
    );
  }
  if (!data) {
    return (
      <div className="p-8 text-sm text-red-700 bg-[#FFFDF9] border border-red-200 rounded-2xl">
        Failed to load dashboard overview. Refresh to try again.
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Revenue',
      hint: 'Confirmed sales (INR)',
      value: formatINR(data.kpis.totalRevenue),
      icon: IndianRupee,
    },
    {
      label: 'Total Orders',
      hint: 'All placed orders',
      value: String(data.kpis.totalOrders),
      icon: ShoppingBag,
    },
    {
      label: 'Pending Orders',
      hint: 'Awaiting dispatch',
      value: String(data.kpis.pendingOrders),
      icon: Clock,
    },
    {
      label: 'Delivered Orders',
      hint: 'Completed shipments',
      value: String(data.kpis.deliveredOrders),
      icon: CheckCircle2,
    },
    {
      label: 'Cancelled Orders',
      hint: 'Cancelled / stopped',
      value: String(data.kpis.cancelledOrders),
      icon: XCircle,
    },
    {
      label: 'Total Customers',
      hint: 'Registered profiles',
      value: String(data.kpis.totalCustomers),
      icon: Users,
    },
    {
      label: 'Active Products',
      hint: 'Live on /products',
      value: String(data.kpis.totalProducts),
      icon: Package,
    },
    {
      label: 'Low-Stock Sizes',
      hint: 'Below threshold alert',
      value: String(data.kpis.lowStockCount),
      icon: AlertTriangle,
    },
  ];

  const maxMonthlyRev = Math.max(1, ...data.monthlyRevenueChart.map((m) => m.revenue));
  const maxDailySales = Math.max(1, ...data.salesChart.map((d) => d.sales));

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl text-[#472807]">Store Overview</h1>
        <p className="text-xs text-[#946B4A] mt-1">
          Live snapshot of your Dark Power catalog, inventory health, customer accounts, and sales.
        </p>
      </div>

      {/* KPI Cards (2-column grid on mobile, 4-column on xl) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-3.5 sm:p-5 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]"
          >
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[#946B4A] font-semibold truncate">
                {c.label}
              </p>
              <p className="font-serif text-xl sm:text-2xl text-[#472807] mt-0.5 sm:mt-1 truncate">
                {c.value}
              </p>
              <p className="text-[10px] sm:text-[11px] text-[#946B4A]/80 mt-0.5 truncate">
                {c.hint}
              </p>
            </div>
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FFDEC1] border border-[#E3BE9E] flex items-center justify-center text-[#7A2326] shrink-0">
              <c.icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-[#472807]">Monthly Revenue (INR)</h2>
              <p className="text-[11px] text-[#946B4A]">Confirmed order totals grouped by month</p>
            </div>
          </div>

          {data.monthlyRevenueChart.length === 0 ? (
            <p className="text-xs text-[#946B4A] py-4">
              No monthly online order revenue recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.monthlyRevenueChart.map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex justify-between text-xs text-[#946B4A]">
                    <span>{m.label}</span>
                    <span className="text-[#472807] font-semibold">
                      {formatINR(m.revenue)} ({m.orders} orders)
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#FFDEC1] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#7A2326] rounded-full"
                      style={{ width: `${Math.max(4, (m.revenue / maxMonthlyRev) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-[#472807]">30-Day Sales Velocity</h2>
              <p className="text-[11px] text-[#946B4A]">Daily order volume over the past month</p>
            </div>
          </div>

          {data.salesChart.length === 0 ? (
            <p className="text-xs text-[#946B4A] py-4">No online sales recorded in the last 30 days.</p>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="flex items-end gap-1.5 sm:gap-2 h-44 pt-4 border-b border-[#E3BE9E] min-w-[360px] sm:min-w-0">
                {data.salesChart.map((d) => (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1 group min-w-[14px]">
                    <div
                      title={`${d.date}: ${formatINR(d.sales)}`}
                      className="w-full rounded-t-md bg-[#946B4A] hover:bg-[#7A2326] transition-colors"
                      style={{ height: `${Math.max(8, (d.sales / maxDailySales) * 140)}px` }}
                    />
                    <span className="text-[9px] text-[#946B4A] truncate max-w-full">
                      {d.date.slice(5)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders, Best Sellers, Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <div className="lg:col-span-7 bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-[#472807]">Recent Orders</h2>
              <p className="text-[11px] text-[#946B4A]">Latest customer checkouts</p>
            </div>
          </div>

          {data.recentOrders.length === 0 ? (
            <p className="text-xs text-[#946B4A]">No online orders placed yet.</p>
          ) : (
            <>
              {/* Mobile Order Cards */}
              <div className="md:hidden space-y-2.5">
                {data.recentOrders.map((o) => (
                  <div
                    key={o._id}
                    className="rounded-xl border border-[#E3BE9E]/80 bg-[#FFF5EC]/60 p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#472807] truncate">
                        #{o.orderNumber} • {o.customerName}
                      </p>
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#FFDEC1]/80 text-[#472807] text-[10px]">
                        {o.orderStatus}
                      </span>
                    </div>
                    <span className="font-semibold text-[#472807] shrink-0">
                      {formatINR(o.pricing.totalAmount)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Desktop Orders Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E3BE9E] text-[#946B4A] uppercase tracking-wider">
                      <th className="py-2">Order</th>
                      <th className="py-2">Customer</th>
                      <th className="py-2">Status</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FFDEC1]">
                    {data.recentOrders.map((o) => (
                      <tr key={o._id}>
                        <td className="py-2.5 font-medium text-[#472807]">{o.orderNumber}</td>
                        <td className="py-2.5 text-[#946B4A]">{o.customerName}</td>
                        <td className="py-2.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FFDEC1]/70 text-[#472807] text-[10px]">
                            {o.orderStatus}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-semibold text-[#472807]">
                          {formatINR(o.pricing.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4 sm:space-y-6">
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 sm:p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
                <Award className="w-4 h-4" />
              </div>
              <h2 className="font-serif text-xl text-[#472807]">Best-Selling Boxes</h2>
            </div>
            <div className="space-y-2.5 text-xs pt-1">
              {data.bestSellers.map((b) => (
                <div
                  key={b._id}
                  className="flex items-center justify-between gap-3 border-b border-[#FFDEC1] pb-2 last:border-none"
                >
                  <span className="font-medium text-[#472807] min-w-0 flex-1 truncate">{b.name}</span>
                  <span className="text-[#946B4A] font-medium shrink-0">{b.salesCount} boxes</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 sm:p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h2 className="font-serif text-xl text-[#472807]">Stock Status Alerts</h2>
            </div>
            {data.lowStockProducts.length === 0 ? (
              <p className="text-xs text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> All product sizes have healthy inventory.
              </p>
            ) : (
              <div className="space-y-2 text-xs">
                {data.lowStockProducts.map((v) => (
                  <div key={v._id} className="flex justify-between text-red-800">
                    <span>
                      {v.product?.name} ({v.sku})
                    </span>
                    <strong>{v.stock} left</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
