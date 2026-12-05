import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname, '..'),
  images: {
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: '**' },
    ],
  },
  async redirects() {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api/v1';
      const res = await fetch(`${apiUrl}/storefront/sitemap-data`, {
        next: { revalidate: 300 },
      });
      if (!res.ok) return [];
      const json = (await res.json()) as {
        data?: { seo?: { redirects?: Array<{ fromPath: string; toPath: string; statusCode: 301 | 302; isActive: boolean }> } };
      };
      const rules = json.data?.seo?.redirects || [];
      return rules
        .filter((r) => r.isActive && r.fromPath && r.toPath)
        .map((r) => ({
          source: r.fromPath,
          destination: r.toPath,
          permanent: r.statusCode === 301,
        }));
    } catch {
      return [];
    }
  },
};

export default nextConfig;
