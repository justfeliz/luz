import { memo, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { productImages as IMAGES } from "@/lib/product-images";
import { productThumbnails } from "@/lib/product-thumbnails";

export const ProductGallery = memo(function ProductGallery({ title: TITLE }: { title: string }) {
  const [idx, setIdx] = useState(0);
  const [requested, setRequested] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, startX: 0, startScroll: 0 });
  const slide = (i: number) => {
    const el = scroller.current;
    if (!el || !el.clientWidth) return;
    setRequested(Math.max(0, Math.min(IMAGES.length - 1, i)));
    const target = Math.max(0, Math.min(IMAGES.length - 1, i)) * el.clientWidth;
    el.scrollTo({ left: target, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    setIdx(Math.round(target / el.clientWidth));
  };

  const scrollRaf = useRef(0);
  useEffect(() => () => { if (scrollRaf.current) cancelAnimationFrame(scrollRaf.current); }, []);
  const onScroll = () => {
    if (scrollRaf.current) return;
    scrollRaf.current = requestAnimationFrame(() => {
      scrollRaf.current = 0;
      const el = scroller.current;
      if (el) {
        const n = Math.round(el.scrollLeft / el.clientWidth);
        setIdx((v) => (v === n ? v : n));
      }
    });
  };
  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: el.scrollLeft, behavior: "instant" });
    drag.current = { active: true, startX: event.clientX, startScroll: el.scrollLeft };
    el.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current.active || event.pointerType !== "mouse") return;
    const el = scroller.current;
    if (el) el.scrollLeft = drag.current.startScroll - (event.clientX - drag.current.startX);
  };
  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    drag.current.active = false;
    const el = scroller.current;
    if (!el) return;
    if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
    slide(Math.max(0, Math.min(IMAGES.length - 1, Math.round(el.scrollLeft / el.clientWidth))));
  };
  return <>
        {/* Gallery */}
        <div id="top" className="relative scroll-mt-24">
          <div
            ref={scroller}
            onScroll={onScroll}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            className="flex cursor-grab snap-x snap-mandatory overflow-x-auto overscroll-x-contain select-none [-webkit-overflow-scrolling:touch] [touch-action:pan-x_pan-y] active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {IMAGES.map((src, i) => (
              <img key={i} src={Math.abs(i - idx) <= 1 || Math.abs(i - requested) <= 1 ? src : undefined} alt={`${TITLE} - foto ${i + 1}`} width={1200} height={1200} loading={i === idx || i === requested ? "eager" : "lazy"} decoding="async" fetchPriority={i ? "low" : "high"}
                draggable={false}
                className="aspect-square w-full shrink-0 snap-center snap-always bg-background object-contain" />
            ))}
          </div>
          {idx > 0 && (
            <Button variant="unstyled" size="unstyled" aria-label="Foto anterior" onClick={() => slide(idx - 1)} className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-3 shadow">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          )}
          {idx < IMAGES.length - 1 && (
            <Button variant="unstyled" size="unstyled" aria-label="Próxima foto" onClick={() => slide(idx + 1)} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-3 shadow">
              <ChevronRight className="h-5 w-5" />
            </Button>
          )}
          <span className="absolute bottom-3 right-3 rounded-full bg-foreground/50 px-2 py-0.5 text-[11px] text-background">
            {idx + 1}/{IMAGES.length}
          </span>
        </div>
        <div className="flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
          {IMAGES.map((src, i) => (
            <Button variant="unstyled" size="unstyled" key={i} aria-label={`Ver foto ${i + 1}`} onClick={() => slide(i)}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded border-2 ${idx === i ? "border-foreground" : "border-transparent"}`}>
              <img src={productThumbnails[i] ?? src} alt="" width={56} height={56} loading="lazy" decoding="async" className="h-full w-full object-contain" />
            </Button>
          ))}
        </div>

  </>;
});
