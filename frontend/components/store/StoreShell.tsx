import React from 'react';
import { StoreProvider } from '@/context/StoreContext';
import { Header } from '@/components/store/Header';
import { Footer } from '@/components/store/Footer';
import { CartDrawer } from '@/components/store/CartDrawer';
import { getStorefrontBootstrap } from '@/lib/bootstrap';
import { WebsiteSettings } from '@/types';

async function getInitialSettings(): Promise<WebsiteSettings | null> {
  const data = await getStorefrontBootstrap();
  return data?.settings || null;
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
