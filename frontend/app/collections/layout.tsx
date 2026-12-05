import React from 'react';
import { StoreShell } from '@/components/store/StoreShell';

export default function CollectionsLayout({ children }: { children: React.ReactNode }) {
  return <StoreShell>{children}</StoreShell>;
}
