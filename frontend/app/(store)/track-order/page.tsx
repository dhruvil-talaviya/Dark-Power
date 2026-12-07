'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Package, Search, Truck } from 'lucide-react';
import { apiFetch, formatINR } from '@/lib/api';
import { BrandLoader } from '@/components/store/BrandLoader';

interface TrackResult {
  order: {
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    createdAt: string;
    pricing: { totalAmount: number };
    shippingAddress: { city: string; state: string; pincode: string };
    statusHistory: Array<{ status: string; timestamp: string; note?: string }>;
    items: Array<{ productName: string; variantLabel: string; quantity: number }>;
  };
  shipment: {
    awbCode?: string;
    courierName?: string;
    trackingUrl?: string;
    shippingStatus?: string;
    estimatedDeliveryDate?: string;
    trackingEvents?: Array<{ date: string; status: string; activity: string; location: string }>;
  } | null;
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackResult | null>(null);

  const performLookup = async (num: string, mail: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch<TrackResult>(
        `/orders/track?orderNumber=${encodeURIComponent(num.trim())}&email=${encodeURIComponent(
          mail.trim()
        )}`
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order not found');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const n = searchParams.get('orderNumber');
    const e = searchParams.get('email');
    if (n && e) {
      void performLookup(n, e);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderNumber, email);
  };

  return (
    <div className="luxury-container py-14 max-w-3xl space-y-10">
      <div className="text-center space-y-3">
        <p className="text-xs uppercase tracking-[0.25em] text-[#946B4A]">Pan-India Dispatch</p>
        <h1 className="font-serif text-4xl text-[#472807]">Track Your Order</h1>
        <p className="text-sm text-[#946B4A]">
          Enter your Dark Power order number and email address for real-time atelier and
          Shiprocket courier updates.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E3BE9E] p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4"
      >
        <input
          type="text"
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="Order Number (e.g. MT-261201-12345)"
          className="sm:col-span-5 px-4 py-3 border border-[#E3BE9E] text-sm uppercase"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address"
          className="sm:col-span-5 px-4 py-3 border border-[#E3BE9E] text-sm"
        />
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-2 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-widest py-3 flex items-center justify-center gap-1.5 hover:bg-[#946B4A]"
        >
          <Search className="w-4 h-4" /> Track
        </button>
      </form>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>
      )}

      {result && (
        <div className="bg-white border border-[#E3BE9E] p-8 space-y-6">
          <div className="flex flex-wrap justify-between gap-4 border-b border-[#E3BE9E] pb-5">
            <div>
              <p className="font-serif text-2xl text-[#472807]">{result.order.orderNumber}</p>
              <p className="text-xs text-[#946B4A] mt-1">
                Destination: {result.order.shippingAddress.city},{' '}
                {result.order.shippingAddress.state} - {result.order.shippingAddress.pincode}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-[#472807] text-[#946B4A] text-xs uppercase tracking-wider">
                {result.order.orderStatus}
              </span>
              <p className="text-sm font-semibold text-[#472807] mt-1">
                {formatINR(result.order.pricing.totalAmount)}
              </p>
            </div>
          </div>

          {result.shipment?.awbCode && (
            <div className="p-4 bg-[#FFDEC1] border border-[#E3BE9E] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#472807]" />
                <span>
                  Courier: <strong>{result.shipment.courierName}</strong> • AWB:{' '}
                  <strong>{result.shipment.awbCode}</strong>
                </span>
              </div>
              {result.shipment.estimatedDeliveryDate && (
                <span className="text-[#946B4A]">
                  Est. Delivery: {result.shipment.estimatedDeliveryDate}
                </span>
              )}
            </div>
          )}

          <div className="space-y-4">
            <h2 className="font-serif text-lg text-[#472807] flex items-center gap-2">
              <Package className="w-4 h-4" /> Order & Dispatch Timeline
            </h2>
            <div className="space-y-3 border-l-2 border-[#946B4A] pl-5">
              {[...result.order.statusHistory].reverse().map((ev, idx) => (
                <div key={idx} className="relative">
                  <CheckCircle2 className="w-4 h-4 text-[#472807] bg-[#FFFDF9] absolute -left-[29px] top-0.5" />
                  <p className="text-sm font-semibold text-[#472807]">{ev.status}</p>
                  {ev.note && <p className="text-xs text-[#946B4A]">{ev.note}</p>}
                  <p className="text-[11px] text-[#946B4A]/70 mt-0.5">
                    {new Date(ev.timestamp).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading order tracker" />}>
      <TrackOrderContent />
    </Suspense>
  );
}
