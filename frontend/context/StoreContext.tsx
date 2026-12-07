'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import {
  STOREFRONT_SETTINGS_UPDATED_EVENT,
  STOREFRONT_SETTINGS_UPDATED_KEY,
} from '@/lib/storefrontSync';
import { PricingSummary, UserProfile, WebsiteSettings } from '@/types';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  user: UserProfile | null;
  setUser: (u: UserProfile | null) => void;
  settings: WebsiteSettings | null;
  cart: PricingSummary;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  wishlistIds: string[];
  addToCart: (productId: string, variantId: string, quantity?: number, giftMessage?: string) => Promise<void>;
  updateCartQty: (productId: string, variantId: string, quantity: number) => Promise<void>;
  removeFromCart: (variantId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  refreshCart: (deliveryMethod?: 'standard' | 'express') => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  logout: () => Promise<void>;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const emptyCart: PricingSummary = {
  items: [],
  totalWeightKg: 0,
  subtotal: 0,
  discount: 0,
  shippingCharge: 0,
  taxRatePercent: 18,
  taxAmount: 0,
  totalAmount: 0,
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings?: WebsiteSettings | null;
}) {
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<WebsiteSettings | null>(initialSettings || null);

  useEffect(() => {
    if (initialSettings) setSettings(initialSettings);
  }, [initialSettings]);
  const [cart, setCart] = useState<PricingSummary>(emptyCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const refreshCart = useCallback(async (deliveryMethod: 'standard' | 'express' = 'standard') => {
    try {
      const data = await apiFetch<PricingSummary>(`/cart?deliveryMethod=${deliveryMethod}`);
      setCart(data);
    } catch {
      // Keep current cart state if backend temporarily unreachable
    }
  }, []);

  const fetchWishlist = useCallback(async () => {
    try {
      const list = await apiFetch<Array<{ _id: string }>>('/wishlist');
      setWishlistIds(list.map((p) => p._id));
    } catch {
      setWishlistIds([]);
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await apiFetch<{ settings: WebsiteSettings }>('/storefront/bootstrap', {
        cache: 'no-store',
      });
      if (res?.settings) setSettings(res.settings);
    } catch {
      // Keep the current storefront settings if the API is temporarily unavailable.
    }
  }, []);

  const hasSkippedInitialSync = useRef(Boolean(initialSettings));

  useEffect(() => {
    if (hasSkippedInitialSync.current) {
      hasSkippedInitialSync.current = false;
      return;
    }
    void refreshSettings();
  }, [pathname, refreshSettings]);

  const allowAuth = Boolean(settings?.storefrontControls?.enableCustomerAuth);
  const allowCart = Boolean(settings?.storefrontControls?.enableCart);
  const settingsLoaded = Boolean(settings);

  useEffect(() => {
    if (settingsLoaded) return;
    let active = true;
    apiFetch<{ settings: WebsiteSettings }>('/storefront/bootstrap')
      .then((res) => {
        if (active && res?.settings) setSettings(res.settings);
      })
      .catch(() => {
        // Keep defaults cleanly if backend is unreachable
      });
    return () => {
      active = false;
    };
  }, [settingsLoaded]);

  useEffect(() => {
    let active = true;

    if (allowAuth) {
      const token = typeof window !== 'undefined' ? localStorage.getItem('mt_customer_token') : null;
      if (token) {
        apiFetch<UserProfile>('/auth/me')
          .then((u) => {
            if (!active) return;
            setUser(u);
            void fetchWishlist();
          })
          .catch(() => {
            localStorage.removeItem('mt_customer_token');
          });
      }
    }

    if (allowCart) {
      void refreshCart();
    }

    return () => {
      active = false;
    };
  }, [allowAuth, allowCart, fetchWishlist, refreshCart]);

  useEffect(() => {
    const refresh = () => {
      void refreshSettings();
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STOREFRONT_SETTINGS_UPDATED_KEY) refresh();
    };

    const handleSettingsUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ settings?: WebsiteSettings }>).detail;
      if (detail?.settings) setSettings(detail.settings);
      else refresh();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) refresh();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(STOREFRONT_SETTINGS_UPDATED_EVENT, handleSettingsUpdated);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(STOREFRONT_SETTINGS_UPDATED_EVENT, handleSettingsUpdated);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshSettings]);

  const addToCart = async (
    productId: string,
    variantId: string,
    quantity = 1,
    giftMessage?: string
  ) => {
    const existing = cart.items.find((i) => i.variantId === variantId);
    const nextQty = (existing?.quantity || 0) + quantity;
    const data = await apiFetch<PricingSummary>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, variantId, quantity: nextQty, giftMessage }),
    });
    setCart(data);
    setCartOpen(true);
    showToast('Added to your Dark Power bag');
  };

  const updateCartQty = async (productId: string, variantId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(variantId);
      return;
    }
    const data = await apiFetch<PricingSummary>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, variantId, quantity }),
    });
    setCart(data);
  };

  const removeFromCart = async (variantId: string) => {
    const data = await apiFetch<PricingSummary>(`/cart/items/${variantId}`, {
      method: 'DELETE',
    });
    setCart(data);
    showToast('Removed item from bag', 'info');
  };

  const applyCoupon = async (code: string) => {
    const data = await apiFetch<PricingSummary>('/cart/coupon', {
      method: 'POST',
      body: JSON.stringify({ couponCode: code }),
    });
    setCart(data);
    showToast(code ? `Privilege code ${code.toUpperCase()} applied` : 'Coupon removed');
  };

  const toggleWishlist = async (productId: string) => {
    if (!user) {
      showToast('Please sign in to save chocolates to your wishlist', 'info');
      return;
    }
    const res = await apiFetch<{ added: boolean; products: string[] }>('/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    });
    setWishlistIds(res.products);
    showToast(res.added ? 'Saved to your wishlist' : 'Removed from wishlist', 'info');
  };

  const logout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => { });
    localStorage.removeItem('mt_customer_token');
    setUser(null);
    setWishlistIds([]);
    showToast('Signed out gracefully', 'info');
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        setUser,
        settings,
        cart,
        cartOpen,
        setCartOpen,
        wishlistIds,
        addToCart,
        updateCartQty,
        removeFromCart,
        applyCoupon,
        refreshCart,
        toggleWishlist,
        logout,
        showToast,
      }}
    >
      {children}

      {/* Luxury Toast Viewport */}
      <div className="fixed right-4 top-4 z-[100] flex max-w-[calc(100vw-2rem)] flex-col gap-2 pointer-events-none sm:right-5 sm:top-5">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-5 py-3 text-sm tracking-wide border rounded-full shadow-lg transition-all ${t.type === 'error'
                ? 'bg-[#7A2326] text-[#FFFDF9] border-[#946B4A]'
                : 'bg-[#472807] text-[#FFFDF9] border-[#946B4A]'
              }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
