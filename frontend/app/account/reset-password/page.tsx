'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { BrandLoader } from '@/components/store/BrandLoader';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useStore();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      showToast('Password updated. Please sign in.');
      router.push('/account');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reset failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="luxury-container py-16">
      <form
        onSubmit={handleSubmit}
        className="max-w-md mx-auto bg-white border border-[#E3BE9E] p-8 space-y-4"
      >
        <h1 className="font-serif text-2xl text-[#472807]">Set New Password</h1>
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (min 8 chars)"
          className="w-full px-4 py-3 border border-[#E3BE9E] text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 bg-[#472807] text-[#FFFDF9] text-xs sm:text-sm tracking-wide font-semibold"
        >
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading password reset" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
