import React from 'react';
import { StoreShell } from '@/components/store/StoreShell';

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return <StoreShell>{children}</StoreShell>;
}
