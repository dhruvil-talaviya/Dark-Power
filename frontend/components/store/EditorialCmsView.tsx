import React, { cache } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { API_BASE_URL, isRemoteImageUrl } from '@/lib/api';

interface CmsPageData {
  slug: string;
  title: string;
  subtitle?: string;
  content: string;
  heroImage?: string;
}

export const fetchCmsPage = cache(async (slug: string): Promise<CmsPageData | null> => {
  try {
    const res = await fetch(`${API_BASE_URL}/pages/${slug}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: CmsPageData };
    return json.data || null;
  } catch {
    return null;
  }
});

function renderInlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#29150F]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedContent(content: string) {
  const blocks = content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, blockIdx) => {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const nodes: React.ReactNode[] = [];
    let bulletBuffer: string[] = [];

    const flushBullets = (keyPrefix: string) => {
      if (bulletBuffer.length === 0) return;
      nodes.push(
        <ul
          key={`${keyPrefix}-ul`}
          className="list-disc pl-5 space-y-2 text-sm sm:text-base leading-relaxed text-[#472807]/85"
        >
          {bulletBuffer.map((item, idx) => (
            <li key={idx}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
      bulletBuffer = [];
    };

    lines.forEach((line, lineIdx) => {
      const key = `${blockIdx}-${lineIdx}`;
      if (line.startsWith('- ')) {
        bulletBuffer.push(line.slice(2).trim());
        return;
      }

      flushBullets(key);

      if (line.startsWith('# ')) {
        nodes.push(
          <h2 key={key} className="font-serif text-xl sm:text-2xl text-[#29150F] pt-1">
            {line.slice(2).trim()}
          </h2>
        );
      } else if (
        line.startsWith('**') &&
        line.endsWith('**') &&
        line.length > 4 &&
        !line.slice(2, -2).includes('**')
      ) {
        nodes.push(
          <h2 key={key} className="font-serif text-xl sm:text-2xl text-[#29150F] pt-1">
            {line.slice(2, -2).trim()}
          </h2>
        );
      } else {
        nodes.push(
          <p key={key} className="text-sm sm:text-base leading-relaxed text-[#472807]/85">
            {renderInlineBold(line)}
          </p>
        );
      }
    });

    flushBullets(`${blockIdx}-end`);

    return (
      <div key={blockIdx} className="space-y-3">
        {nodes}
      </div>
    );
  });
}

export function EditorialCmsView({
  page,
  fallbackTitle,
  fallbackSubtitle,
  fallbackContent,
  fallbackImage,
}: {
  page: CmsPageData | null;
  fallbackTitle: string;
  fallbackSubtitle: string;
  fallbackContent: string;
  fallbackImage?: string;
}) {
  const title = page?.title || fallbackTitle;
  const subtitle = page?.subtitle || fallbackSubtitle;
  const content = page?.content || fallbackContent;
  const image = page?.heroImage || fallbackImage;

  return (
    <div className="luxury-container min-w-0 max-w-4xl space-y-8 overflow-hidden py-10 sm:py-16">
      <div className="space-y-3 border-b border-[#3B2118]/20 pb-8">
        <p className="atelier-eyebrow">Dark Power</p>
        <h1 className="break-words font-serif text-3xl leading-[1.08] text-[#29150F] sm:text-5xl">
          {title}
        </h1>
        <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-[#946B4A]">
          {subtitle}
        </p>
      </div>

      {image && (
        <div className="atelier-image-frame relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#29150F]">
          <Image src={image} alt={title} fill unoptimized={isRemoteImageUrl(image)} className="object-cover" />
        </div>
      )}

      <div className="rounded-2xl sm:rounded-3xl border border-[#E3BE9E] bg-[#FFFDF9] p-6 sm:p-10 space-y-6 shadow-[0_10px_30px_rgba(71,40,7,0.05)]">
        {renderFormattedContent(content)}
      </div>

      <div className="text-center pt-2">
        <Link
          href="/products"
          className="atelier-button"
        >
          Explore Signature Dates
        </Link>
      </div>
    </div>
  );
}
