export function normalizeRoutePath(path: string): string {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

const FLAVOUR_SLUG_HINTS: Record<string, string[]> = {
  mango: ['/collections/mango', '/products/mango-chocolate-dates'],
  vanilla: ['/collections/vanilla', '/products/vanilla-chocolate-dates'],
  rose: ['/collections/rose', '/products/rose-chocolate-dates'],
  assorted: ['/combos', '/products/combo-of-all-three-flavors', '/collections/combos'],
};

export function isHeaderNavActive(href: string, pathname: string): boolean {
  const cleanHref = normalizeRoutePath(href);
  const cleanPath = normalizeRoutePath(pathname);

  if (cleanHref === '/') {
    return cleanPath === '/';
  }

  if (cleanHref === '/combos') {
    return (
      cleanPath === '/combos' ||
      cleanPath.startsWith('/combos/') ||
      FLAVOUR_SLUG_HINTS.assorted.some((h) => cleanPath === h || cleanPath.startsWith(`${h}/`))
    );
  }

  if (cleanHref === '/products') {
    if (FLAVOUR_SLUG_HINTS.assorted.some((h) => cleanPath === h || cleanPath.startsWith(`${h}/`))) {
      return false;
    }
    return (
      cleanPath === '/products' ||
      cleanPath.startsWith('/products/') ||
      cleanPath.startsWith('/collections/')
    );
  }

  return cleanPath === cleanHref || cleanPath.startsWith(`${cleanHref}/`);
}

export function isFooterLinkActive(
  href: string,
  pathname: string,
  currentFlavour?: string | null
): boolean {
  const cleanPath = normalizeRoutePath(pathname);
  const [rawTargetPath, rawQuery] = href.split('?');
  const targetPath = normalizeRoutePath(rawTargetPath);
  const targetParams = rawQuery ? new URLSearchParams(rawQuery) : null;
  const targetFlavour = targetParams?.get('flavour')?.toLowerCase() || null;
  const activeFlavour = currentFlavour?.toLowerCase() || null;

  if (targetPath === '/combos') {
    if (cleanPath === '/products' && activeFlavour === 'assorted') {
      return true;
    }
    return (
      cleanPath === '/combos' ||
      FLAVOUR_SLUG_HINTS.assorted.some((hint) => cleanPath === hint || cleanPath.startsWith(`${hint}/`))
    );
  }

  if (targetFlavour) {
    if (cleanPath === '/products' && activeFlavour === targetFlavour) {
      return true;
    }
    const hints = FLAVOUR_SLUG_HINTS[targetFlavour] || [];
    return hints.some((hint) => cleanPath === hint || cleanPath.startsWith(`${hint}/`));
  }

  if (targetPath === '/products') {
    if (cleanPath === '/products') {
      return !activeFlavour || !FLAVOUR_SLUG_HINTS[activeFlavour];
    }
    const matchedByFlavourLink = Object.values(FLAVOUR_SLUG_HINTS)
      .flat()
      .some((hint) => cleanPath === hint || cleanPath.startsWith(`${hint}/`));
    if (matchedByFlavourLink) {
      return false;
    }
    return cleanPath.startsWith('/products/') || cleanPath.startsWith('/collections/');
  }

  if (targetPath === '/') {
    return cleanPath === '/';
  }

  return cleanPath === targetPath || cleanPath.startsWith(`${targetPath}/`);
}
