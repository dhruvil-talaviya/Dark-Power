export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api/v1';

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const ADMIN_TOKEN_KEY = 'mt_admin_token';
export const ADMIN_SESSION_EXPIRY_KEY = 'mt_admin_session_expires_at';
export const ADMIN_REMEMBER_ME_KEY = 'mt_admin_remember_me';
export const ADMIN_REMEMBERED_EMAIL_KEY = 'mt_admin_remembered_email';

export function getAdminAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ADMIN_TOKEN_KEY) || sessionStorage.getItem(ADMIN_TOKEN_KEY);
}

export function storeAdminAccessToken(token: string, rememberMe?: boolean) {
  if (typeof window === 'undefined') return;
  const shouldRemember =
    rememberMe ?? localStorage.getItem(ADMIN_REMEMBER_ME_KEY) === 'true';
  if (shouldRemember) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } else {
    sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

export function clearAdminAccessToken() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  sessionStorage.removeItem(ADMIN_TOKEN_KEY);
}

type ApiOptions = RequestInit & {
  token?: string;
  isAdmin?: boolean;
  retryAfterRefresh?: boolean;
};

type ApiDownloadOptions = {
  token?: string;
  isAdmin?: boolean;
  filename?: string;
  retryAfterRefresh?: boolean;
};

let adminRefreshPromise: Promise<string | null> | null = null;
let customerRefreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(isAdmin: boolean): Promise<string | null> {
  if (isAdmin && typeof window !== 'undefined') {
    const sessionExpiresAt = Number(localStorage.getItem(ADMIN_SESSION_EXPIRY_KEY) || 0);
    if (!sessionExpiresAt || sessionExpiresAt <= Date.now()) {
      clearAdminAccessToken();
      return null;
    }
  }

  const endpoint = isAdmin ? '/admin/auth/refresh' : '/auth/refresh';
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    credentials: 'include',
  });
  const json = (await response.json().catch(() => null)) as {
    data?: { accessToken?: string; sessionExpiresAt?: number };
  } | null;
  const accessToken = json?.data?.accessToken;

  if (!response.ok || !accessToken) {
    if (typeof window !== 'undefined') {
      if (isAdmin) clearAdminAccessToken();
      else localStorage.removeItem('mt_customer_token');
    }
    return null;
  }

  if (typeof window !== 'undefined') {
    if (isAdmin) storeAdminAccessToken(accessToken);
    else localStorage.setItem('mt_customer_token', accessToken);
    if (isAdmin && json?.data?.sessionExpiresAt) {
      localStorage.setItem(ADMIN_SESSION_EXPIRY_KEY, String(json.data.sessionExpiresAt));
    }
  }
  return accessToken;
}

function getRefreshAccessToken(isAdmin: boolean): Promise<string | null> {
  if (isAdmin) {
    adminRefreshPromise ||= refreshAccessToken(true).finally(() => {
      adminRefreshPromise = null;
    });
    return adminRefreshPromise;
  }

  customerRefreshPromise ||= refreshAccessToken(false).finally(() => {
    customerRefreshPromise = null;
  });
  return customerRefreshPromise;
}

export function getCartSessionId(): string {
  if (typeof window === 'undefined') return '';
  let sid = localStorage.getItem('mt_cart_session');
  if (!sid) {
    sid = `sess_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    localStorage.setItem('mt_cart_session', sid);
  }
  return sid;
}

export async function apiFetch<T>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const { token, isAdmin = false, retryAfterRefresh = false, headers, ...rest } = options;

  const mergedHeaders: Record<string, string> = {
    ...((headers as Record<string, string>) || {}),
  };

  if (!(rest.body instanceof FormData) && !mergedHeaders['Content-Type']) {
    mergedHeaders['Content-Type'] = 'application/json';
  }

  const storedToken =
    token ||
    (typeof window !== 'undefined'
      ? isAdmin
        ? getAdminAccessToken()
        : localStorage.getItem('mt_customer_token')
      : null);

  if (storedToken) {
    mergedHeaders.Authorization = `Bearer ${storedToken}`;
  }

  if (typeof window !== 'undefined' && !isAdmin) {
    mergedHeaders['x-cart-session'] = getCartSessionId();
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: mergedHeaders,
    credentials: 'include',
  });

  const json = await res.json().catch(() => ({
    success: false,
    error: { message: 'Unexpected server response' },
  }));

  if (!res.ok) {
    const isAuthRoute = path.includes('/auth/login') || path.includes('/auth/refresh') || path.includes('/auth/logout');
    if (res.status === 401 && !retryAfterRefresh && !isAuthRoute && typeof window !== 'undefined') {
      const refreshedToken = await getRefreshAccessToken(isAdmin);
      if (refreshedToken) {
        return apiFetch<T>(path, {
          ...options,
          token: refreshedToken,
          retryAfterRefresh: true,
        });
      }
    }
    throw new Error(json?.error?.message || `Request failed (${res.status})`);
  }

  return json.data as T;
}

export async function apiDownload(
  path: string,
  options: ApiDownloadOptions = {}
): Promise<void> {
  const { token, isAdmin = false, filename, retryAfterRefresh = false } = options;
  const storedToken =
    token ||
    (typeof window !== 'undefined'
      ? isAdmin
        ? getAdminAccessToken()
        : localStorage.getItem('mt_customer_token')
      : null);
  const headers: Record<string, string> = {};

  if (storedToken) {
    headers.Authorization = `Bearer ${storedToken}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers,
  });

  if (!res.ok) {
    const json = await res.json().catch(() => null);
    const isAuthRoute = path.includes('/auth/login') || path.includes('/auth/refresh') || path.includes('/auth/logout');
    if (res.status === 401 && !retryAfterRefresh && !isAuthRoute && typeof window !== 'undefined') {
      const refreshedToken = await getRefreshAccessToken(isAdmin);
      if (refreshedToken) {
        return apiDownload(path, {
          ...options,
          token: refreshedToken,
          retryAfterRefresh: true,
        });
      }
    }
    throw new Error(json?.error?.message || `Download failed (${res.status})`);
  }

  const blob = await res.blob();
  const contentDisposition = res.headers.get('content-disposition');
  const headerFilename = contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1];
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = filename || headerFilename || 'download';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Returns true when an image URL points to an external CDN/host (e.g. Cloudinary)
 * so Next/Image can load it directly without failing or double-proxying via /_next/image.
 */
export function isRemoteImageUrl(src?: string): boolean {
  return Boolean(src && /^https?:\/\//i.test(src.trim()));
}

export function getPrimaryProductImage(
  images?: Array<{ url?: string; alt?: string; isPrimary?: boolean }>,
  fallback = '/images/products/darkpower-vanilla.jpg'
): { url: string; alt?: string } {
  if (!Array.isArray(images) || images.length === 0) {
    return { url: fallback };
  }
  const primary = images.find((img) => img.isPrimary && img.url?.trim()) || images.find((img) => img.url?.trim());
  return {
    url: primary?.url?.trim() || fallback,
    alt: primary?.alt?.trim() || undefined,
  };
}

export function resolveProductFlavour(product: {
  name: string;
  slug: string;
  flavour?: 'mango' | 'vanilla' | 'rose' | 'assorted';
}): 'mango' | 'vanilla' | 'rose' | 'assorted' {
  const lowerName = product.name.toLowerCase();
  const lowerSlug = product.slug.toLowerCase();
  if (
    product.flavour === 'assorted' ||
    /\b(combo|assorted|trio|hamper)\b/.test(lowerName) ||
    /combo|assorted|trio|hamper/.test(lowerSlug)
  ) {
    return 'assorted';
  }
  if (product.flavour) return product.flavour;
  if (lowerName.includes('mango')) return 'mango';
  if (lowerName.includes('rose')) return 'rose';
  return 'vanilla';
}

function normalizePublicOrigin(urlStr: string): string {
  const withProto = /^https?:\/\//i.test(urlStr) ? urlStr : `https://${urlStr}`;
  const parsed = new URL(withProto);
  if (
    parsed.hostname === 'darkpowerchocolate.com' ||
    (process.env.NODE_ENV === 'production' &&
      (parsed.hostname === 'localhost' || parsed.hostname.endsWith('.vercel.app')))
  ) {
    return 'https://www.darkpowerchocolate.com';
  }
  return parsed.origin;
}

/** Resolves canonical origin from Admin SEO settings when valid, falling back to SITE_URL. */
export function getCanonicalBaseUrl(configuredUrl?: string): string {
  const raw = (configuredUrl || '').trim();
  if (raw && !raw.includes('localhost')) {
    try {
      return normalizePublicOrigin(raw);
    } catch {
      // fall through to SITE_URL
    }
  }
  try {
    return normalizePublicOrigin(SITE_URL);
  } catch {
    return 'https://www.darkpowerchocolate.com';
  }
}

/** Resolves relative asset or page paths into an absolute public URL for sharing/OG tags. */
export function toAbsolutePublicUrl(pathOrUrl?: string, baseUrl = SITE_URL): string {
  const raw = (pathOrUrl || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/^https?:\/\/darkpowerchocolate\.com(?=\/|$)/i, 'https://www.darkpowerchocolate.com');
  }
  const cleanBase = baseUrl.replace(/\/$/, '');
  if (raw === '/') return cleanBase;
  const cleanPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${cleanBase}${cleanPath}`;
}

/** Builds a WhatsApp order/enquiry URL containing product details, link, and photo URL. */
export function buildProductWhatsAppUrl(params: {
  whatsappNumber?: string;
  productName: string;
  productSlug: string;
  variantLabel?: string;
  weightGrams?: number;
  price: number;
  imageUrl?: string;
}): string {
  const cleanPhone = (params.whatsappNumber || '919800000000').replace(/[^0-9]/g, '');
  const productUrl = toAbsolutePublicUrl(`/products/${params.productSlug}`);
  const photoUrl = toAbsolutePublicUrl(params.imageUrl);
  const packInfo = params.variantLabel
    ? `${params.variantLabel}${params.weightGrams ? ` (${params.weightGrams}g)` : ''}`
    : 'Standard Box';

  const lines = [
    'Hi Dark Power, I would like to order:',
    `• *Product:* ${params.productName}`,
    `• *Pack:* ${packInfo}`,
    `• *Price:* ${formatINR(params.price)}`,
    `• *Product Link:* ${productUrl}`,
    ...(photoUrl ? [`• *Product Photo:* ${photoUrl}`] : []),
  ];

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}
