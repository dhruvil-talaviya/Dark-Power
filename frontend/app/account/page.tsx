'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { useSearchParams } from 'next/navigation';
import {
  Download,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Trash2,
  UserRound,
  XCircle,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { API_BASE_URL, apiFetch, formatINR } from '@/lib/api';
import { Address, Product, UserProfile } from '@/types';
import { ProductCard } from '@/components/store/ProductCard';
import { BrandLoader } from '@/components/store/BrandLoader';

interface OrderRecord {
  _id: string;
  orderNumber: string;
  invoiceNumber: string;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  pricing: { totalAmount: number; subtotal: number; discount: number; shippingCharge: number; taxAmount: number };
  items: Array<{
    _id: string;
    productName: string;
    variantLabel: string;
    quantity: number;
    lineTotal: number;
  }>;
  statusHistory: Array<{ status: string; timestamp: string; note?: string }>;
}

function AccountContent() {
  const searchParams = useSearchParams();
  const { settings, user, setUser, logout, showToast } = useStore();
  const allowAuth = Boolean(settings?.storefrontControls?.enableCustomerAuth);

  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [tab, setTab] = useState<'orders' | 'addresses' | 'wishlist' | 'profile'>(
    (searchParams.get('tab') as 'orders' | 'addresses' | 'wishlist' | 'profile') || 'orders'
  );

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);

  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');

  const [newAddress, setNewAddress] = useState({
    fullName: '',
    mobile: '',
    pincode: '',
    state: '',
    city: '',
    houseNumber: '',
    street: '',
    landmark: '',
    addressType: 'Home' as 'Home' | 'Work' | 'Gift' | 'Other',
  });
  const [showAddressForm, setShowAddressForm] = useState(false);

  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const hasGoogleOAuth = Boolean(googleClientId && !googleClientId.includes('your_google'));

  const loadAccountData = useCallback(async () => {
    try {
      const [ordData, addrData, wishData] = await Promise.all([
        apiFetch<OrderRecord[]>('/account/orders'),
        apiFetch<Address[]>('/account/addresses'),
        apiFetch<Product[]>('/wishlist'),
      ]);
      setOrders(ordData);
      setAddresses(addrData);
      setWishlistProducts(wishData);
    } catch {
      // ignore if token expired
    }
  }, []);

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone || '');
      void loadAccountData();
    }
  }, [user, loadAccountData]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (authMode === 'forgot') {
        await apiFetch('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        showToast('Password reset instructions sent if the account exists');
        setAuthMode('login');
        return;
      }

      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const body =
        authMode === 'login'
          ? { email, password }
          : { name, email, phone: phone || undefined, password };

      const res = await apiFetch<{ accessToken: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      localStorage.setItem('mt_customer_token', res.accessToken);
      setUser(res.user);
      showToast(authMode === 'login' ? 'Welcome back to Dark Power' : 'Account created');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Authentication failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const initGoogleSignIn = () => {
    const g = (window as unknown as {
      google?: {
        accounts?: {
          id?: {
            initialize: (cfg: Record<string, unknown>) => void;
            renderButton: (el: HTMLElement | null, opts: Record<string, unknown>) => void;
          };
        };
      };
    }).google;
    if (!g?.accounts?.id || !hasGoogleOAuth) return;
    g.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (resp: { credential: string }) => {
        try {
          const data = await apiFetch<{ accessToken: string; user: UserProfile }>('/auth/google', {
            method: 'POST',
            body: JSON.stringify({ credential: resp.credential }),
          });
          localStorage.setItem('mt_customer_token', data.accessToken);
          setUser(data.user);
          showToast('Signed in with Google');
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Google login failed', 'error');
        }
      },
    });
    g.accounts.id.renderButton(document.getElementById('google-signin-btn'), {
      theme: 'outline',
      size: 'large',
      width: 340,
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiFetch<UserProfile>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      setUser(updated);
      showToast('Profile updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/account/addresses', {
        method: 'POST',
        body: JSON.stringify(newAddress),
      });
      setShowAddressForm(false);
      await loadAccountData();
      showToast('Delivery address saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save address', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await apiFetch(`/account/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a._id !== id));
    showToast('Address removed', 'info');
  };

  const handleCancelOrder = async (orderId: string) => {
    const reason = window.prompt('Reason for cancelling this order:');
    if (!reason) return;
    try {
      await apiFetch(`/account/orders/${orderId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      await loadAccountData();
      showToast('Order cancelled');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancellation failed', 'error');
    }
  };

  const handleReturnOrder = async (orderId: string) => {
    const reason = window.prompt('Please describe the reason for your return/refund request:');
    if (!reason) return;
    try {
      await apiFetch(`/account/orders/${orderId}/return`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      await loadAccountData();
      showToast('Return & refund request submitted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Return request failed', 'error');
    }
  };

  if (!allowAuth && !user) {
    return (
      <div className="luxury-container py-20 text-center space-y-5 max-w-lg mx-auto">
        <p className="text-xs uppercase tracking-[0.25em] text-[#946B4A] font-semibold">
          Dark Power Concierge
        </p>
        <h1 className="font-serif text-3xl text-[#472807]">
          Customer Accounts Currently Disabled
        </h1>
        <p className="text-sm text-[#946B4A] leading-relaxed">
          Customer sign-in and registration are currently managed by the store administrator. Browse our signature collection or reach out directly for orders.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/products"
            className="px-7 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs uppercase tracking-[0.18em] font-semibold"
          >
            Explore Products
          </Link>
          <Link
            href="/contact"
            className="px-7 py-3 border border-[#7A2326] text-[#7A2326] rounded-full text-xs uppercase tracking-[0.18em] font-semibold"
          >
            Contact Us
          </Link>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="luxury-container py-16">
        {hasGoogleOAuth && (
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
            onLoad={initGoogleSignIn}
          />
        )}
        <div className="max-w-md mx-auto bg-white border border-[#E3BE9E] p-8 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs uppercase tracking-[0.25em] text-[#946B4A]">Dark Power</p>
            <h1 className="font-serif text-3xl text-[#472807]">
              {authMode === 'login'
                ? 'Customer Sign In'
                : authMode === 'register'
                ? 'Create Your Account'
                : 'Reset Password'}
            </h1>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-4 py-3 border border-[#E3BE9E] text-sm"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile Number (Optional)"
                  className="w-full px-4 py-3 border border-[#E3BE9E] text-sm"
                />
              </>
            )}
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full px-4 py-3 border border-[#E3BE9E] text-sm"
            />
            {authMode !== 'forgot' && (
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 8 characters)"
                className="w-full px-4 py-3 border border-[#E3BE9E] text-sm"
              />
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.2em] hover:bg-[#946B4A]"
            >
              {submitting
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Sign In'
                : authMode === 'register'
                ? 'Create Account'
                : 'Send Reset Link'}
            </button>
          </form>

          {hasGoogleOAuth && (
            <div className="pt-2 flex justify-center">
              <div id="google-signin-btn" />
            </div>
          )}

          <div className="text-center text-xs text-[#946B4A] space-y-2 pt-2 border-t border-[#FFDEC1]">
            {authMode === 'login' ? (
              <>
                <p>
                  New to Dark Power?{' '}
                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className="underline text-[#472807] font-medium"
                  >
                    Create Account
                  </button>
                </p>
                <p>
                  <button
                    type="button"
                    onClick={() => setAuthMode('forgot')}
                    className="underline"
                  >
                    Forgot Password?
                  </button>
                </p>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className="underline text-[#472807] font-medium"
              >
                Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="luxury-container py-12 space-y-8">
      <div className="border-b border-[#E3BE9E] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[#946B4A]">Customer Concierge</p>
          <h1 className="font-serif text-3xl text-[#472807]">Welcome, {user.name}</h1>
          <p className="text-xs text-[#946B4A] mt-1">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#E3BE9E] text-xs uppercase tracking-widest text-[#472807] hover:border-[#472807]"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-3 border-b border-[#E3BE9E] pb-4">
        {[
          { id: 'orders', label: 'Orders & Invoices', icon: Package },
          { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
          { id: 'wishlist', label: 'Wishlist', icon: Heart },
          { id: 'profile', label: 'Profile Settings', icon: UserRound },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs uppercase tracking-[0.16em] border ${
              tab === item.id
                ? 'bg-[#472807] text-[#FFFDF9] border-[#472807]'
                : 'bg-white text-[#472807] border-[#E3BE9E]'
            }`}
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="p-10 bg-white border border-[#E3BE9E] text-center space-y-3">
              <p className="font-serif text-xl text-[#472807]">No Orders Placed Yet</p>
              <Link
                href="/products"
                className="inline-block px-6 py-3 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-[0.18em]"
              >
                Explore Chocolates
              </Link>
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord._id} className="bg-white border border-[#E3BE9E] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#FFDEC1] pb-4">
                  <div>
                    <p className="font-serif text-lg text-[#472807]">{ord.orderNumber}</p>
                    <p className="text-xs text-[#946B4A]">
                      {new Date(ord.createdAt).toLocaleDateString('en-IN')} • Status:{' '}
                      <strong className="text-[#472807]">{ord.orderStatus}</strong> • Payment:{' '}
                      <span className="uppercase">{ord.paymentStatus}</span>
                    </p>
                  </div>
                  <p className="text-lg font-semibold text-[#472807]">
                    {formatINR(ord.pricing.totalAmount)}
                  </p>
                </div>

                <div className="space-y-1.5 text-sm text-[#946B4A]">
                  {ord.items.map((item) => (
                    <div key={item._id} className="flex justify-between">
                      <span>
                        {item.productName} ({item.variantLabel}) × {item.quantity}
                      </span>
                      <span className="text-[#472807]">{formatINR(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href={`/track-order?orderNumber=${encodeURIComponent(
                      ord.orderNumber
                    )}&email=${encodeURIComponent(user.email)}`}
                    className="px-4 py-2 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-wider"
                  >
                    Track Shipment
                  </Link>
                  <a
                    href={`${API_BASE_URL}/account/orders/${ord._id}/invoice`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#472807] text-[#472807] text-xs uppercase tracking-wider"
                  >
                    <Download className="w-3.5 h-3.5" /> Invoice PDF
                  </a>
                  {['Order Placed', 'Payment Confirmed', 'Processing'].includes(ord.orderStatus) && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(ord._id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-red-700 text-red-700 text-xs uppercase tracking-wider"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel Order
                    </button>
                  )}
                  {ord.orderStatus === 'Delivered' && (
                    <button
                      type="button"
                      onClick={() => handleReturnOrder(ord._id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#946B4A] text-[#946B4A] text-xs uppercase tracking-wider"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Request Return
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="font-serif text-2xl text-[#472807]">Saved Delivery Addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddressForm((p) => !p)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-wider"
            >
              <Plus className="w-4 h-4" /> Add Address
            </button>
          </div>

          {showAddressForm && (
            <form
              onSubmit={handleAddAddress}
              className="bg-white border border-[#E3BE9E] p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newAddress.fullName}
                onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                className="px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
              />
              <input
                type="tel"
                required
                placeholder="10-digit Mobile"
                value={newAddress.mobile}
                onChange={(e) => setNewAddress({ ...newAddress, mobile: e.target.value })}
                className="px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
              />
              <input
                type="text"
                required
                placeholder="6-digit PIN Code"
                value={newAddress.pincode}
                onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                className="px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
              />
              <input
                type="text"
                required
                placeholder="City"
                value={newAddress.city}
                onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                className="px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
              />
              <input
                type="text"
                required
                placeholder="State"
                value={newAddress.state}
                onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                className="px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
              />
              <input
                type="text"
                required
                placeholder="House / Flat No."
                value={newAddress.houseNumber}
                onChange={(e) => setNewAddress({ ...newAddress, houseNumber: e.target.value })}
                className="px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
              />
              <input
                type="text"
                required
                placeholder="Street & Area"
                value={newAddress.street}
                onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                className="px-3.5 py-2.5 border border-[#E3BE9E] text-sm sm:col-span-2"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-3 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-widest"
              >
                Save Address
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className="bg-white border border-[#E3BE9E] p-5 flex justify-between items-start"
              >
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-[#472807]">
                    {addr.fullName}{' '}
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 bg-[#FFDEC1] ml-2">
                      {addr.addressType}
                    </span>
                  </p>
                  <p className="text-[#946B4A]">
                    {addr.houseNumber}, {addr.street}
                  </p>
                  <p className="text-[#946B4A]">
                    {addr.city}, {addr.state} - {addr.pincode}
                  </p>
                  <p className="text-xs text-[#946B4A]">Mobile: {addr.mobile}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr._id)}
                  aria-label="Delete address"
                  className="text-[#946B4A] hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="p-10 bg-white border border-[#E3BE9E] text-center">
              <p className="font-serif text-xl text-[#472807]">Your wishlist is empty</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {wishlistProducts.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg bg-white border border-[#E3BE9E] p-6 space-y-4"
        >
          <h2 className="font-serif text-2xl text-[#472807]">Profile Preferences</h2>
          <div>
            <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-[#E3BE9E] text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-7 py-3 bg-[#472807] text-[#FFFDF9] text-xs uppercase tracking-widest"
          >
            Save Profile
          </button>
        </form>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading customer account" />}>
      <AccountContent />
    </Suspense>
  );
}
