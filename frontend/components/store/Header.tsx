'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Heart, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { apiFetch, formatINR } from '@/lib/api';
import { isHeaderNavActive } from '@/lib/navigation';
import { useScrollLock } from '@/lib/useScrollLock';
import { Product } from '@/types';
import { useStore } from '@/context/StoreContext';
import { DarkPowerLogo } from './DarkPowerLogo';

const QUICK_SEARCH_TERMS = ['Mango', 'Vanilla', 'Rose', 'Medjool'];

export function Header() {
  const { settings, cart, setCartOpen, user, wishlistIds } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const router = useRouter();
  const pathname = usePathname() || '/';

  useScrollLock(mobileMenuOpen, () => setMobileMenuOpen(false));

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<{ products: Product[] }>(
          `/products?search=${encodeURIComponent(q)}&limit=5`
        );
        if (!cancelled) setSearchResults(res.products || []);
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchOpen, searchQuery]);

  const allowAuth = Boolean(settings?.storefrontControls?.enableCustomerAuth);
  const allowCart = Boolean(settings?.storefrontControls?.enableCart);
  const waNum = (settings?.storefrontControls?.whatsappOrderNumber || '919800000000').replace(
    /[^0-9]/g,
    ''
  );
  const waHref = `https://wa.me/${waNum}?text=${encodeURIComponent(
    'Hi Dark Power, I would like to enquire about your signature Chocolate Dates.'
  )}`;

  const itemCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'Products', href: '/products' },
    { label: 'About', href: '/about' },
    { label: 'Feedback', href: '/feedback' },
    { label: 'Contact', href: '/contact' },
  ];

  const handleSearchSubmit = (e?: React.SyntheticEvent) => {
    e?.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    if (trimmed) {
      router.push(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/products');
    }
  };

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#E3BE9E]">
        {/* Announcement Bar (Off by default — controlled by Admin CMS) */}
        {Boolean(settings?.announcementBar?.enabled) && (
          <div className="bg-[#7A2326] text-[#FFFDF9] text-[11px] sm:text-xs py-2 px-4 text-center tracking-wide">
            <span>
              {settings?.announcementBar?.text ||
                'Complimentary Insulated Pan-India Delivery on Orders Above ₹1,499 • Use DARKPOWER10'}
            </span>
            {settings?.announcementBar?.linkHref && (
              <Link
                href={settings.announcementBar.linkHref}
                className="ml-2 text-[#FF8AA2] hover:text-[#FFFDF9] underline underline-offset-4 font-medium whitespace-nowrap"
              >
                {settings.announcementBar.linkText || 'Explore Products'}
              </Link>
            )}
          </div>
        )}

        {/* Main Navigation */}
        <div className="luxury-container min-h-[68px] sm:h-[88px] py-1.5 sm:py-0 grid grid-cols-[auto_1fr_auto] lg:flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center justify-start lg:hidden">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileMenuOpen(true)}
                className="p-2 -ml-2 rounded-xl text-[#472807] hover:bg-[#FFDEC1] transition-colors"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>

            <Link
              href="/"
              className="inline-flex flex-col items-center justify-center min-w-0 py-1 justify-self-center lg:justify-self-auto px-1"
              aria-label={`${settings?.brandName || 'Dark Power'} Home`}
            >
              <DarkPowerLogo size="sm" />
              <span className="font-sans font-semibold text-[7px] sm:text-[9px] tracking-[0.11em] sm:tracking-[0.22em] text-[#946B4A] uppercase mt-1 leading-tight text-center">
                {settings?.slogan?.trim() || 'Luxury Chocolate Dates'}
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
              {navLinks.map((item) => {
                const active = isHeaderNavActive(item.href, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`relative py-1.5 text-xs uppercase tracking-[0.16em] transition-colors whitespace-nowrap ${
                      active
                        ? 'text-[#7A2326] font-bold'
                        : 'text-[#472807] hover:text-[#7A2326] font-medium'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#7A2326]"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center justify-end gap-1 sm:gap-2">
              <button
                type="button"
                aria-label="Search chocolate dates"
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen((prev) => !prev)}
                className={`p-2 rounded-full transition-colors ${
                  searchOpen
                    ? 'bg-[#FFDEC1] text-[#7A2326]'
                    : 'text-[#472807] hover:bg-[#FFDEC1]'
                }`}
              >
                <Search className="w-[18px] h-[18px] stroke-[1.6]" />
              </button>

              {allowAuth && (
                <>
                  <Link
                    href="/account?tab=wishlist"
                    aria-label="Wishlist"
                    aria-current={isHeaderNavActive('/account', pathname) ? 'page' : undefined}
                    className={`relative p-2 rounded-full transition-colors hidden sm:inline-flex ${
                      isHeaderNavActive('/account', pathname)
                        ? 'bg-[#FFDEC1] text-[#7A2326]'
                        : 'text-[#472807] hover:bg-[#FFDEC1]'
                    }`}
                  >
                    <Heart className="w-[18px] h-[18px] stroke-[1.6]" />
                    {wishlistIds.length > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#946B4A]" />
                    )}
                  </Link>

                  <Link
                    href="/account"
                    aria-label={user ? 'Customer account' : 'Sign in'}
                    aria-current={isHeaderNavActive('/account', pathname) ? 'page' : undefined}
                    className={`p-2 rounded-full transition-colors flex items-center gap-1.5 ${
                      isHeaderNavActive('/account', pathname)
                        ? 'bg-[#FFDEC1] text-[#7A2326]'
                        : 'text-[#472807] hover:bg-[#FFDEC1]'
                    }`}
                  >
                    <UserRound className="w-[18px] h-[18px] stroke-[1.6]" />
                    {user && (
                      <span className="hidden md:inline text-xs font-medium text-[#946B4A]">
                        {user.name.split(' ')[0]}
                      </span>
                    )}
                  </Link>
                </>
              )}

              {allowCart ? (
                <button
                  type="button"
                  aria-label="Shopping bag"
                  onClick={() => setCartOpen(true)}
                  className="relative p-2 rounded-full text-[#472807] hover:bg-[#FFDEC1] transition-colors"
                >
                  <ShoppingBag className="w-[18px] h-[18px] stroke-[1.6]" />
                  {itemCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#7A2326] text-[#FFFDF9] text-[10px] flex items-center justify-center font-semibold">
                      {itemCount}
                    </span>
                  )}
                </button>
              ) : (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center px-5 py-2 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs tracking-wide font-semibold hover:bg-[#472807] transition-colors"
                >
                  Enquire
                </a>
              )}
            </div>
          </div>

          {/* Expandable Search Bar + Live Product Results */}
          {searchOpen && (
            <div className="border-t border-[#E3BE9E] bg-[#FFDEC1]/95 py-3 shadow-[0_14px_30px_rgba(71,40,7,0.12)]">
              <div className="luxury-container space-y-3">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 sm:gap-3 bg-[#FFFDF9] border border-[#E3BE9E] rounded-full px-3.5 py-1.5 shadow-xs">
                  <Search className="w-4 h-4 text-[#946B4A] shrink-0" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Mango, Vanilla, Rose, Medjool..."
                    className="flex-1 min-w-0 bg-transparent text-sm text-[#472807] placeholder-[#946B4A]/70 focus:outline-none py-1.5"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear search query"
                      onClick={() => {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      }}
                      className="p-1 text-[#946B4A] hover:text-[#7A2326] shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-4 sm:px-5 py-1.5 sm:py-2 bg-[#7A2326] text-[#FFFDF9] text-xs font-semibold tracking-wide rounded-full hover:bg-[#472807] transition-colors shrink-0"
                  >
                    Search
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    className="p-1.5 text-[#946B4A] hover:text-[#472807] shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>

                {!searchQuery.trim() ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[11px] uppercase tracking-[0.14em] text-[#946B4A] font-semibold mr-1">
                      Popular:
                    </span>
                    {QUICK_SEARCH_TERMS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSearchQuery(term)}
                        className="px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#E3BE9E] text-[#472807] font-medium hover:border-[#7A2326] hover:text-[#7A2326] transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                    <Link
                      href="/products"
                      onClick={() => setSearchOpen(false)}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#7A2326] hover:underline"
                    >
                      All Products <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] overflow-y-auto overscroll-contain max-h-[60dvh] shadow-sm">
                    {searching ? (
                      <p className="px-4 py-4 text-xs text-[#946B4A]">
                        Searching Dark Power collection...
                      </p>
                    ) : searchResults.length === 0 ? (
                      <div className="px-4 py-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <p className="text-[#946B4A]">
                          No exact match for &ldquo;{searchQuery.trim()}&rdquo;.
                        </p>
                        <Link
                          href="/products"
                          onClick={() => setSearchOpen(false)}
                          className="font-semibold text-[#7A2326] hover:underline"
                        >
                          Browse All Products →
                        </Link>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#FFDEC1]">
                        {searchResults.map((item) => {
                          const variant =
                            item.variants?.find((v) => v.isDefault) || item.variants?.[0];
                          const rawPrice = variant?.price ?? item.basePrice;
                          const rawDiscount = variant?.discountPrice ?? item.discountPrice;
                          const finalPrice =
                            rawDiscount && rawDiscount > 0 && rawDiscount < rawPrice
                              ? rawDiscount
                              : rawPrice;
                          const thumb =
                            item.images?.[0]?.url || '/images/products/darkpower-vanilla.jpg';
                          return (
                            <Link
                              key={item._id}
                              href={`/products/${item.slug}`}
                              onClick={() => setSearchOpen(false)}
                              className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[#FFDEC1]/30 transition-colors"
                            >
                              <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[#FFDEC1] shrink-0">
                                <Image
                                  src={thumb}
                                  alt={item.name}
                                  fill
                                  sizes="44px"
                                  className="object-cover object-center"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-serif text-sm text-[#472807] truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-[#946B4A] truncate">
                                  {item.shortDescription}
                                </p>
                              </div>
                              <span className="text-xs font-semibold text-[#7A2326] shrink-0">
                                {formatINR(finalPrice)}
                              </span>
                            </Link>
                          );
                        })}
                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="w-full px-4 py-2.5 text-center text-xs font-semibold text-[#7A2326] bg-[#FFF5EC]/60 hover:bg-[#FFDEC1]/60 transition-colors"
                        >
                          View all search results for &ldquo;{searchQuery.trim()}&rdquo; →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

      </header>

      {/* Mobile Drawer (Rendered outside <header> so fixed inset-0 covers full viewport height) */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-[70] bg-[#472807]/60 backdrop-blur-xs lg:hidden overscroll-contain"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[84vw] max-w-xs h-[100dvh] bg-[#FFFDF9] p-6 flex flex-col justify-between overflow-y-auto overscroll-contain shadow-2xl border-r border-[#E3BE9E]"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E3BE9E]">
                <div className="inline-flex flex-col items-center">
                  <DarkPowerLogo size="sm" />
                  <span className="font-sans font-semibold text-[7.5px] tracking-[0.14em] text-[#946B4A] uppercase mt-1 leading-snug text-center">
                    {settings?.slogan?.trim() || 'Luxury Chocolate Dates'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-2 -mr-2 rounded-lg hover:bg-[#FFDEC1]"
                >
                  <X className="w-5 h-5 text-[#472807]" />
                </button>
              </div>
              <nav className="flex flex-col mt-4 space-y-1" aria-label="Mobile navigation">
                {navLinks.map((item) => {
                  const active = isHeaderNavActive(item.href, pathname);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`py-3 px-3 text-sm uppercase tracking-[0.14em] transition-colors flex items-center justify-between border-b border-[#FFDEC1] ${
                        active
                          ? 'bg-[#FFDEC1]/70 text-[#7A2326] font-semibold border-l-[3px] border-l-[#7A2326] rounded-r-xl'
                          : 'font-medium text-[#472807] hover:text-[#7A2326]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full bg-[#7A2326] shrink-0"
                        />
                      )}
                    </Link>
                  );
                })}
                {allowCart && (
                  <Link
                    href="/track-order"
                    aria-current={isHeaderNavActive('/track-order', pathname) ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`py-3 px-3 text-sm uppercase tracking-[0.14em] transition-colors flex items-center justify-between border-b border-[#FFDEC1] ${
                      isHeaderNavActive('/track-order', pathname)
                        ? 'bg-[#FFDEC1]/70 text-[#7A2326] font-semibold border-l-[3px] border-l-[#7A2326] rounded-r-xl'
                        : 'font-medium text-[#472807] hover:text-[#7A2326]'
                    }`}
                  >
                    <span>Track Your Order</span>
                    {isHeaderNavActive('/track-order', pathname) && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[#7A2326] shrink-0"
                      />
                    )}
                  </Link>
                )}
                {allowAuth && (
                  <Link
                    href="/account"
                    aria-current={isHeaderNavActive('/account', pathname) ? 'page' : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`py-3 px-3 text-sm uppercase tracking-[0.14em] transition-colors flex items-center justify-between ${
                      isHeaderNavActive('/account', pathname)
                        ? 'bg-[#FFDEC1]/70 text-[#7A2326] font-semibold border-l-[3px] border-l-[#7A2326] rounded-r-xl'
                        : 'font-medium text-[#472807] hover:text-[#7A2326]'
                    }`}
                  >
                    <span>My Account &amp; Wishlist</span>
                    {isHeaderNavActive('/account', pathname) && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full bg-[#7A2326] shrink-0"
                      />
                    )}
                  </Link>
                )}
              </nav>
            </div>

            <div className="pt-5 border-t border-[#E3BE9E] space-y-4">
              {!allowCart && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-center text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors"
                >
                  Order on WhatsApp
                </a>
              )}
              <p className="text-xs text-[#946B4A] text-center">
                Mango • Vanilla • Rose Chocolate Dates
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
