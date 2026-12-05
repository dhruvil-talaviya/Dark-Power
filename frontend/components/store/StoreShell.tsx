import React from 'react';
import { StoreProvider } from '@/context/StoreContext';
import { Header } from '@/components/store/Header';
import { Footer } from '@/components/store/Footer';
import { CartDrawer } from '@/components/store/CartDrawer';
import { API_BASE_URL } from '@/lib/api';
import { WebsiteSettings } from '@/types';

async function getInitialSettings(): Promise<WebsiteSettings | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/storefront/bootstrap`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { settings?: WebsiteSettings } };
    return json.data?.settings || null;
  } catch {
    return null;
  }
}

export async function StoreShell({ children }: { children: React.ReactNode }) {
  const settings = await getInitialSettings();
  return (
    <StoreProvider initialSettings={settings}>
      <div className="min-h-screen flex flex-col bg-[#FFDEC1]">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        {settings?.storefrontControls?.enableCart && <CartDrawer />}
      </div>
    </StoreProvider>
  );
}
