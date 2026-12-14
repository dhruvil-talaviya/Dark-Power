'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { Product } from '@/types';
import {
  buildProductWhatsAppUrl,
  formatINR,
  getPrimaryProductImage,
  isRemoteImageUrl,
  resolveProductFlavour,
} from '@/lib/api';
import { useStore } from '@/context/StoreContext';

const FLAVOUR_BADGE_MAP: Record<string, { bg: string; text: string; label: string }> = {
  mango: { bg: 'bg-[#E9B84A]/25 border-[#E9B84A]', text: 'text-[#472807]', label: 'Mango' },
  vanilla: { bg: 'bg-[#E3BE9E]/80 border-[#946B4A]/60', text: 'text-[#472807]', label: 'Vanilla' },
  rose: { bg: 'bg-[#FF8AA2]/30 border-[#FF8AA2]', text: 'text-[#472807]', label: 'Rose' },
  assorted: { bg: 'bg-[#FFDEC1] border-[#946B4A]/60', text: 'text-[#472807]', label: 'Combo' },
};

export function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const { settings, addToCart, toggleWishlist, wishlistIds, showToast } = useStore();
  const [adding, setAdding] = useState(false);

  const allowAuth = Boolean(settings?.storefrontControls?.enableCustomerAuth);
  const allowCart = Boolean(settings?.storefrontControls?.enableCart);
  const waNum = (settings?.storefrontControls?.whatsappOrderNumber || '919800000000').replace(
    /[^0-9]/g,
    ''
  );

  const defaultVariant =
    product.variants?.find((v) => v.isDefault) || product.variants?.[0];
  const price = defaultVariant?.price ?? product.basePrice;
  const discountPrice = defaultVariant?.discountPrice ?? product.discountPrice;
  const effectivePrice =
    discountPrice && discountPrice > 0 && discountPrice < price ? discountPrice : price;
  const hasDiscount = effectivePrice < price;

  const resolvedImage = getPrimaryProductImage(
    product.images,
    '/images/products/darkpower-vanilla.jpg'
  );
  const [imageSrc, setImageSrc] = useState(resolvedImage.url);

  React.useEffect(() => {
    setImageSrc(resolvedImage.url);
  }, [resolvedImage.url]);

  const isWishlisted = wishlistIds.includes(product._id);
  const flavourKey = resolveProductFlavour(product);
  const badge = FLAVOUR_BADGE_MAP[flavourKey] || FLAVOUR_BADGE_MAP.vanilla;

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!defaultVariant) return;
    setAdding(true);
    try {
      await addToCart(product._id, defaultVariant._id, 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add item', 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="group flex flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] shadow-[0_8px_24px_rgba(71,40,7,0.05)]"
    >
      <div>
        <div className="relative aspect-[4/5] overflow-hidden bg-[#FFFDF9]">
          <Link href={`/products/${product.slug}`} className="block relative w-full h-full">
            <Image
              src={imageSrc}
              alt={resolvedImage.alt || product.name}
              fill
              priority={priority}
              unoptimized={isRemoteImageUrl(imageSrc)}
              onError={() => {
                if (imageSrc !== '/images/products/darkpower-vanilla.jpg') {
                  setImageSrc('/images/products/darkpower-vanilla.jpg');
                }
              }}
              sizes="(max-width: 1024px) 50vw, 33vw"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </Link>

          <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 flex flex-wrap items-center gap-1 sm:gap-1.5">
            <span
              className={`backdrop-blur-xs border text-[10px] sm:text-xs tracking-wide font-semibold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full ${badge.bg} ${badge.text}`}
            >
              {badge.label}
            </span>
            {hasDiscount && (
              <span className="bg-[#7A2326] text-[#FFFDF9] text-[9px] sm:text-[10px] tracking-wide px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full font-medium">
                Save {Math.round(((price - effectivePrice) / price) * 100)}%
              </span>
            )}
          </div>

          {allowAuth && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                void toggleWishlist(product._id);
              }}
              aria-label="Toggle wishlist"
              className="absolute top-2 right-2 sm:top-3.5 sm:right-3.5 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-[#FBF8F1]/90 flex items-center justify-center text-[#29150F] hover:bg-[#29150F] hover:text-[#FBF8F1] transition-colors"
            >
              <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-[#946B4A] text-[#946B4A]' : ''}`} />
            </button>
          )}
        </div>

        <div className="p-3 sm:p-5 space-y-1.5 sm:space-y-2.5">
          <div className="flex items-center justify-between text-[10px] sm:text-xs tracking-wide text-[#946B4A]">
            <span className="truncate">{product.dateVariety || 'Premium Dates'}</span>
            {product.reviewCount > 0 && (
              <span className="flex items-center gap-0.5 sm:gap-1 text-[#472807] font-medium shrink-0">
                <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-[#946B4A] text-[#946B4A]" />
                {product.averageRating.toFixed(1)}
              </span>
            )}
          </div>

          <Link href={`/products/${product.slug}`} className="block">
            <h3 className="font-serif text-base sm:text-xl lg:text-2xl text-[#29150F] group-hover:text-[#B87942] transition-colors leading-snug line-clamp-2">
              {product.name}
            </h3>
          </Link>

          <p className="hidden sm:line-clamp-2 text-xs sm:text-sm text-[#946B4A] leading-relaxed">
            {product.shortDescription}
          </p>

          {product.variants?.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {product.variants.map((v) => (
                <span
                  key={v._id}
                  className="text-[9px] sm:text-[10px] px-1.5 sm:px-2.5 py-0.5 rounded-full bg-[#FFDEC1] border border-[#E3BE9E] text-[#7A2326]"
                >
                  {v.weightGrams}g{v.piecesCount ? ` • ${v.piecesCount} Pcs` : ''}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-1.5 sm:gap-3 border-t border-[#E3BE9E]/70 px-3 pb-3 pt-2.5 sm:px-5 sm:pb-5 sm:pt-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-sm sm:text-lg font-semibold text-[#29150F]">
              {formatINR(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-[10px] sm:text-xs text-[#946B4A]/70 line-through">{formatINR(price)}</span>
            )}
          </div>
          {defaultVariant && (
            <p className="hidden sm:block text-[11px] text-[#946B4A] truncate">{defaultVariant.label}</p>
          )}
        </div>

        {allowCart ? (
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={adding || (defaultVariant && defaultVariant.stock <= 0)}
            className="inline-flex items-center gap-1 rounded-full bg-[#7A2326] px-2.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-semibold tracking-wide text-[#FFFDF9] transition-colors hover:bg-[#472807] disabled:opacity-50 shrink-0 whitespace-nowrap"
          >
            <ShoppingBag className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            {defaultVariant && defaultVariant.stock <= 0 ? 'Sold Out' : adding ? 'Adding...' : 'Add'}
          </button>
        ) : (
          <a
            href={buildProductWhatsAppUrl({
              whatsappNumber: waNum,
              productName: product.name,
              productSlug: product.slug,
              variantLabel: defaultVariant?.label,
              weightGrams: defaultVariant?.weightGrams,
              price: effectivePrice,
              imageUrl: imageSrc,
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-[#7A2326] px-2.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-semibold tracking-wide text-[#FFFDF9] transition-colors hover:bg-[#472807] shrink-0 whitespace-nowrap"
          >
            Enquire
          </a>
        )}
      </div>
    </motion.article>
  );
}
