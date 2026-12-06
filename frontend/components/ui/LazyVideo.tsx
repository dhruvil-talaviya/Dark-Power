'use client';

import React, { useEffect, useRef, useState } from 'react';

interface LazyVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
  poster?: string;
  eager?: boolean;
}

/**
 * Delays video network loading until the element nears the viewport using IntersectionObserver.
 */
export function LazyVideo({
  src,
  poster,
  eager = false,
  className = '',
  autoPlay = true,
  muted = true,
  loop = true,
  playsInline = true,
  ...rest
}: LazyVideoProps) {
  const containerRef = useRef<HTMLVideoElement>(null);
  const [shouldLoad, setShouldLoad] = useState(eager);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (eager || shouldLoad) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, shouldLoad]);

  return (
    <video
      ref={containerRef}
      src={shouldLoad ? src : undefined}
      poster={poster}
      preload={shouldLoad ? (eager ? 'auto' : 'metadata') : 'none'}
      autoPlay={shouldLoad && autoPlay}
      muted={muted}
      loop={loop}
      playsInline={playsInline}
      onLoadedData={() => setReady(true)}
      className={`transition-opacity duration-500 ${ready || !poster ? 'opacity-100' : 'opacity-80'} ${className}`}
      {...rest}
    />
  );
}
