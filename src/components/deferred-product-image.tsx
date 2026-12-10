import { memo, useEffect, useRef, useState } from 'react';

// Native lazy loading can fetch several screens ahead. Attach lower-page originals only near view.
export const DeferredProductImage = memo(function DeferredProductImage({ src, alt }: { src: string; alt: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    if (!('IntersectionObserver' in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '300px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={frame} className="aspect-square w-full rounded-lg bg-background [content-visibility:auto] [contain-intrinsic-size:auto_420px]">
    {visible && <img src={src} alt={alt} width={1200} height={1200} decoding="async" loading="lazy" className="aspect-square w-full rounded-lg object-contain" />}
  </div>;
});