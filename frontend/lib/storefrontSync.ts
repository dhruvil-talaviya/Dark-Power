import { WebsiteSettings } from '@/types';

export const STOREFRONT_SETTINGS_UPDATED_KEY = 'dark-power:storefront-settings-updated';
export const STOREFRONT_SETTINGS_UPDATED_EVENT = 'dark-power:storefront-settings-updated';

export function notifyStorefrontSettingsUpdated(settings?: WebsiteSettings) {
  if (typeof window === 'undefined') return;

  const version = new Date().toISOString();
  window.localStorage.setItem(STOREFRONT_SETTINGS_UPDATED_KEY, version);
  window.dispatchEvent(
    new CustomEvent(STOREFRONT_SETTINGS_UPDATED_EVENT, {
      detail: { settings, version },
    })
  );
}
