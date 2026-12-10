'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR, isRemoteImageUrl } from '@/lib/api';
import { useScrollLock } from '@/lib/useScrollLock';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    applyCoupon,
    settings,
    showToast,
  } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  const isDrawerOpen = Boolean(cartOpen && settings?.storefrontControls?.enableCart);
  useScrollLock(isDrawerOpen, () => setCartOpen(false));

  if (!isDrawerOpen) return null;

  const freeThreshold = settings?.freeShippingThreshold ?? 1499;
  const remainingForFree = Math.max(0, freeThreshold - cart.subtotal);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid coupon', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      className="fixed inset-0 z-50 flex justify-end bg-[#472807]/50 backdrop-blur-xs overscroll-contain"
      onClick={() => setCartOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FFFDF9] h-[100dvh] flex flex-col justify-between shadow-2xl border-l border-[#E3BE9E]"
      >
        <div className="p-5 sm:p-6 border-b border-[#E3BE9E] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#7A2326]" />
            <h2 className="font-serif text-xl text-[#472807]">Your Dark Power Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="p-2 rounded-full text-[#946B4A] hover:bg-[#FFDEC1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.items.length > 0 && (
          <div className="px-5 sm:px-6 py-3 bg-[#FFDEC1] border-b border-[#E3BE9E] text-xs text-[#946B4A]">
            {remainingForFree === 0 ? (
              <p className="text-[#472807] font-medium">
                Complimentary insulated Pan-India delivery unlocked.
              </p>
            ) : (
              <p>
                Add <strong className="text-[#472807]">{formatINR(remainingForFree)}</strong> more
                for free chilled delivery.
              </p>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          {cart.items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#946B4A] stroke-[1.4]" />
              <p className="font-serif text-xl text-[#472807]">Your bag is empty</p>
              <p className="text-sm text-[#946B4A] max-w-xs">
                Explore Mango, Vanilla, and Rose Chocolate Dates crafted with Royal Medjool dates.
              </p>
              <Link
                href="/products"
                onClick={() => setCartOpen(false)}
                className="px-7 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#472807]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            cart.items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-4 pb-5 border-b border-[#FFDEC1] last:border-none"
              >
                <div className="relative w-20 h-24 bg-[#FFDEC1] rounded-xl shrink-0 overflow-hidden">
                  {item.productImage && (
                    <Image
                      src={item.productImage}
                      alt={item.productName}
                      fill
                      unoptimized={isRemoteImageUrl(item.productImage)}
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <Link
                      href={`/products/${item.productSlug}`}
                      onClick={() => setCartOpen(false)}
                      className="font-serif text-sm font-semibold text-[#472807] hover:text-[#7A2326] truncate"
                    >
                      {item.productName}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      aria-label="Remove item"
                      className="text-[#946B4A] hover:text-[#7A2326]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#946B4A] mt-0.5">{item.variantLabel}</p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#E3BE9E] rounded-full bg-[#FFFDF9]">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => updateCartQty(item.productId, item.variantId, item.quantity - 1)}
                        className="px-2.5 py-1.5 text-[#472807] hover:text-[#7A2326]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateCartQty(item.productId, item.variantId, item.quantity + 1)}
                        className="px-2.5 py-1.5 text-[#472807] hover:text-[#7A2326]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-sm font-semibold text-[#472807]">{formatINR(item.lineTotal)}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="p-5 sm:p-6 bg-[#FFFDF9] border-t border-[#E3BE9E] space-y-4">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Tag className="w-3.5 h-3.5 text-[#946B4A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Code (e.g. DARKPOWER10)"
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E3BE9E] rounded-full text-xs uppercase text-[#472807] focus:outline-none focus:border-[#7A2326]"
                />
              </div>
              <button
                type="submit"
                disabled={applying}
                className="px-4 py-2.5 border border-[#472807] rounded-full text-xs font-medium text-[#472807] hover:bg-[#472807] hover:text-white transition-colors shrink-0"
              >
                Apply
              </button>
            </form>

            <div className="space-y-1.5 text-xs text-[#946B4A]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-[#472807]">{formatINR(cart.subtotal)}</span>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Privilege Discount ({cart.couponCode})</span>
                  <span>-{formatINR(cart.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Insulated Shipping</span>
                <span className="text-[#472807]">
                  {cart.shippingCharge === 0 ? 'Complimentary' : formatINR(cart.shippingCharge)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Estimated GST ({cart.taxRatePercent}%)</span>
                <span className="text-[#472807]">{formatINR(cart.taxAmount)}</span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-[#E3BE9E] text-sm font-semibold text-[#472807]">
                <span>Total Payable</span>
                <span>{formatINR(cart.totalAmount)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              className="block w-full py-3.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-center text-xs uppercase tracking-[0.18em] font-semibold hover:bg-[#472807] transition-colors"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
