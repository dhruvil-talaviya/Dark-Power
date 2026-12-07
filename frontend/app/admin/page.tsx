'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChartNoAxesCombined,
  Eye,
  EyeOff,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Palette,
  Settings,
  ShoppingBag,
  TicketPercent,
  Users,
  X,
} from 'lucide-react';
import {
  ADMIN_REMEMBERED_EMAIL_KEY,
  ADMIN_REMEMBER_ME_KEY,
  ADMIN_SESSION_EXPIRY_KEY,
  apiFetch,
  clearAdminAccessToken,
  getAdminAccessToken,
  storeAdminAccessToken,
} from '@/lib/api';
import { DarkPowerLogo } from '@/components/store/DarkPowerLogo';
import { BrandLoader } from '@/components/store/BrandLoader';
import { useScrollLock } from '@/lib/useScrollLock';
import { AdminToastProvider } from '@/components/admin/AdminToastContext';
import { AdminOverviewTab } from '@/components/admin/AdminOverviewTab';
import { AdminProductsTab } from '@/components/admin/AdminProductsTab';
import { AdminOrdersTab } from '@/components/admin/AdminOrdersTab';
import { AdminCustomersTab } from '@/components/admin/AdminCustomersTab';
import { AdminInquiriesTab } from '@/components/admin/AdminInquiriesTab';
import { AdminCouponsTab } from '@/components/admin/AdminCouponsTab';
import { AdminCmsTab } from '@/components/admin/AdminCmsTab';
import { AdminSeoTab } from '@/components/admin/AdminSeoTab';
import { AdminReportsTab } from '@/components/admin/AdminReportsTab';
import { AdminSettingsTab } from '@/components/admin/AdminSettingsTab';

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'customers'
  | 'inquiries'
  | 'coupons'
  | 'cms'
  | 'seo'
  | 'reports'
  | 'settings';

interface AdminSession {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function AdminDashboardPage() {
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [unreadInquiries, setUnreadInquiries] = useState(0);

  useScrollLock(mobileNavOpen, () => setMobileNavOpen(false));

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0 });
    }
  };

  useEffect(() => {
    const token = getAdminAccessToken();
    const sessionExpiresAt = Number(
      typeof window !== 'undefined' ? localStorage.getItem(ADMIN_SESSION_EXPIRY_KEY) || 0 : 0
    );

    if (typeof window !== 'undefined') {
      const rememberedEmail = localStorage.getItem(ADMIN_REMEMBERED_EMAIL_KEY) || '';
      setEmail(rememberedEmail);
      setRememberMe(localStorage.getItem(ADMIN_REMEMBER_ME_KEY) === 'true');
    }

    const clearExpiredSession = () => {
      clearAdminAccessToken();
      localStorage.removeItem(ADMIN_SESSION_EXPIRY_KEY);
      setAdmin(null);
      setChecking(false);
    };

    if (!token || !sessionExpiresAt || sessionExpiresAt <= Date.now()) {
      clearExpiredSession();
      setChecking(false);
      return;
    }

    const timeout = window.setTimeout(clearExpiredSession, sessionExpiresAt - Date.now());
    apiFetch<AdminSession>('/admin/auth/me', { isAdmin: true })
      .then(setAdmin)
      .catch(clearExpiredSession)
      .finally(() => setChecking(false));

    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!admin) {
      setUnreadInquiries(0);
      return;
    }
    let active = true;
    apiFetch<{ unreadCount: number }>('/admin/inquiries', { isAdmin: true })
      .then((response) => {
        if (active) setUnreadInquiries(response.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [admin]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await apiFetch<{
        accessToken: string;
        sessionExpiresAt: number;
        admin: AdminSession;
      }>(
        '/admin/auth/login',
        {
          method: 'POST',
          isAdmin: true,
          body: JSON.stringify({ email, password }),
        }
      );
      localStorage.setItem(ADMIN_REMEMBER_ME_KEY, String(rememberMe));
      if (rememberMe) localStorage.setItem(ADMIN_REMEMBERED_EMAIL_KEY, email.trim());
      else localStorage.removeItem(ADMIN_REMEMBERED_EMAIL_KEY);
      storeAdminAccessToken(res.accessToken, rememberMe);
      localStorage.setItem(ADMIN_SESSION_EXPIRY_KEY, String(res.sessionExpiresAt));
      setAdmin(res.admin);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Admin login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch('/admin/auth/logout', { method: 'POST', isAdmin: true }).catch(() => {});
    clearAdminAccessToken();
    localStorage.removeItem(ADMIN_SESSION_EXPIRY_KEY);
    setAdmin(null);
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#FFDEC1] flex flex-col items-center justify-center gap-4 text-sm text-[#472807]">
        <BrandLoader label="Verifying administrator session" />
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-[#472807] flex items-center justify-center p-4 sm:p-6">
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-3xl shadow-[0_24px_60px_rgba(0,0,0,0.35)] max-w-md w-full p-7 sm:p-10 space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <DarkPowerLogo size="lg" />
            <span className="font-sans font-semibold text-[9px] tracking-[0.26em] text-[#946B4A] uppercase leading-none">
              Luxury Chocolate Dates
            </span>
            <h1 className="font-serif text-3xl text-[#472807] pt-2">Login to Admin</h1>
          </div>

          {loginError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[11px] uppercase tracking-[0.16em] text-[#946B4A] font-semibold block mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@maisontamra.in"
                className="w-full px-4 py-3 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl text-sm text-[#472807] placeholder-[#946B4A]/70 focus:outline-none focus:border-[#7A2326]"
              />
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-[0.16em] text-[#946B4A] font-semibold block mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-4 pr-12 py-3 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl text-sm text-[#472807] placeholder-[#946B4A]/70 focus:outline-none focus:border-[#7A2326]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#7A2326] hover:bg-[#FFDEC1]/60 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#946B4A]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="h-4 w-4 accent-[#7A2326]"
              />
              <span>
                Remember my email on this device
                <span className="block text-[10px] text-[#946B4A]/75">
                  Your password is never stored. Admin access still expires after 30 minutes.
                </span>
              </span>
            </label>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors disabled:opacity-60"
            >
              {loggingIn ? 'Logging In...' : 'Login to Admin'}
            </button>
          </form>

          <div className="text-center pt-1">
            <Link
              href="/"
              className="text-xs text-[#7A2326] hover:text-[#472807] underline underline-offset-4"
            >
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Stock', icon: Package },
    { id: 'orders', label: 'Orders & Shiprocket', icon: ShoppingBag },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'inquiries', label: 'Inquiries', icon: Inbox },
    { id: 'coupons', label: 'Coupons', icon: TicketPercent },
    { id: 'cms', label: 'Website CMS & Social', icon: Palette },
    { id: 'seo', label: 'SEO & Tracking', icon: Globe },
    { id: 'reports', label: 'Reports & Export', icon: ChartNoAxesCombined },
    { id: 'settings', label: 'Settings & Access', icon: Settings },
  ];

  const currentTabLabel = navItems.find((i) => i.id === activeTab)?.label || 'Overview';

  return (
    <AdminToastProvider>
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col lg:flex-row">
        {/* Mobile Top Admin Bar */}
        <div className="lg:hidden bg-[#472807] text-[#FFDEC1] px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-[#946B4A]/35 sticky top-0 z-40">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="p-2 -ml-1 rounded-xl text-[#FFDEC1] hover:bg-[#FFFDF9]/10 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <DarkPowerLogo size="sm" />
          </div>
          <span className="text-[10px] uppercase tracking-[0.14em] bg-[#FF8AA2] text-[#472807] font-semibold px-2.5 py-1 rounded-full truncate max-w-[155px]">
            {currentTabLabel}
          </span>
        </div>

        {/* Mobile Slide-Over Drawer */}
        {mobileNavOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation menu"
            className="fixed inset-0 z-50 bg-[#472807]/65 backdrop-blur-xs lg:hidden overscroll-contain"
            onClick={() => setMobileNavOpen(false)}
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              className="w-[82vw] max-w-[290px] h-[100dvh] bg-[#472807] text-[#FFDEC1] flex flex-col justify-between overflow-y-auto overscroll-contain shadow-2xl border-r border-[#946B4A]/40"
            >
              <div>
                <div className="flex items-center justify-between p-4 border-b border-[#946B4A]/30">
                  <div className="flex flex-col items-start">
                    <DarkPowerLogo size="sm" />
                    <span className="text-[9px] uppercase tracking-[0.2em] text-[#FF8AA2] font-semibold mt-1">
                      Admin Panel
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close admin menu"
                    className="p-2 rounded-xl text-[#FFDEC1] hover:bg-[#FFFDF9]/10"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav className="p-3 space-y-1">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      aria-current={activeTab === item.id ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs tracking-wider transition-colors text-left ${
                        activeTab === item.id
                          ? 'bg-[#FF8AA2] text-[#472807] font-semibold'
                          : 'text-[#FFDEC1]/85 hover:bg-[#FFFDF9]/10 hover:text-[#FFFDF9]'
                      }`}
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.id === 'inquiries' && unreadInquiries > 0 && (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {unreadInquiries > 99 ? '99+' : unreadInquiries}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="p-4 border-t border-[#946B4A]/30 space-y-2.5 text-xs">
                <p className="text-[11px] text-[#FFDEC1]/70 text-center truncate">{admin.name}</p>
                <Link
                  href="/"
                  onClick={() => setMobileNavOpen(false)}
                  className="block text-center py-2.5 rounded-full border border-[#FF8AA2]/45 text-[#FFDEC1] hover:bg-[#FF8AA2] hover:text-[#472807] font-medium transition-colors"
                >
                  View Live Storefront
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2 text-[#FFDEC1]/75 hover:text-[#FFFDF9]"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-64 bg-[#472807] text-[#FFDEC1] flex-col justify-between shrink-0 border-r border-[#946B4A]/30 lg:sticky lg:top-0 lg:h-[100dvh] overflow-y-auto overscroll-contain">
          <div>
            <div className="flex flex-col items-center text-center p-6 border-b border-[#946B4A]/30 space-y-1.5">
              <DarkPowerLogo size="md" />
              <span className="text-[9px] uppercase tracking-[0.24em] text-[#FF8AA2] font-semibold">
                Admin Panel
              </span>
              <p className="text-[11px] text-[#FFDEC1]/75 pt-1 truncate max-w-full">
                {admin.name}
              </p>
            </div>
            <nav className="p-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs tracking-wider transition-colors text-left ${
                    activeTab === item.id
                      ? 'bg-[#FF8AA2] text-[#472807] font-semibold'
                      : 'text-[#FFDEC1]/85 hover:bg-[#FFFDF9]/10 hover:text-[#FFFDF9]'
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {item.id === 'inquiries' && unreadInquiries > 0 && (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {unreadInquiries > 99 ? '99+' : unreadInquiries}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-4 border-t border-[#946B4A]/30 space-y-2.5 text-xs">
            <Link
              href="/"
              className="block text-center py-2.5 rounded-full border border-[#FF8AA2]/45 text-[#FFDEC1] hover:bg-[#FF8AA2] hover:text-[#472807] font-medium transition-colors"
            >
              View Live Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2 text-[#FFDEC1]/75 hover:text-[#FFFDF9]"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-3.5 sm:p-6 lg:p-10 overflow-x-hidden bg-[#FFDEC1]/20">
        {unreadInquiries > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab('inquiries')}
            className="mb-5 flex w-full items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm text-red-900 shadow-sm transition hover:bg-red-100"
            aria-label="Open new inquiries"
          >
            <span className="mt-1 h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-600" />
            <span>
              <strong>{unreadInquiries} new {unreadInquiries === 1 ? 'inquiry' : 'inquiries'}</strong>{' '}
              arrived from the Contact page. Open Inquiries to review them.
            </span>
          </button>
        )}
        {activeTab === 'overview' && <AdminOverviewTab />}
        {activeTab === 'products' && <AdminProductsTab />}
        {activeTab === 'orders' && <AdminOrdersTab />}
        {activeTab === 'customers' && <AdminCustomersTab />}
        {activeTab === 'inquiries' && (
          <AdminInquiriesTab onUnreadCountChange={setUnreadInquiries} />
        )}
        {activeTab === 'coupons' && <AdminCouponsTab />}
        {activeTab === 'cms' && <AdminCmsTab />}
        {activeTab === 'seo' && <AdminSeoTab />}
        {activeTab === 'reports' && <AdminReportsTab />}
        {activeTab === 'settings' && <AdminSettingsTab />}
      </main>
    </div>
    </AdminToastProvider>
  );
}
