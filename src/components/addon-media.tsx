import { memo, useRef, useState } from "react";

export const AddonGallery = memo(function AddonGallery({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const go = (i: number) => { const el = track.current; if (el) el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" }); };
  return (
    <div>
      <div className="relative">
        <div ref={track} onScroll={e => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
          {images.map((src, i) => (
            <img key={src} src={src} alt={`${alt} · foto ${i + 1}`} width={600} height={600} decoding="async" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} className="aspect-square w-full shrink-0 snap-center bg-background object-contain" />
          ))}
        </div>
        {images.length > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-foreground/60 px-2 py-0.5 text-[11px] font-semibold text-background">{index + 1}/{images.length}</span>}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
          {images.map((src, i) => (
            <button key={src} type="button" onClick={() => go(i)} aria-label={`Ver foto ${i + 1}`} className={`h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 ${i === index ? "border-tt" : "border-transparent"}`}>
              <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

export const AddonVideos = memo(function AddonVideos({ videos }: { videos: string[] }) {
  return (
    <section className="px-4 py-4">
      <h2 className="mb-2 text-[16px] font-bold">Vídeos de demonstração</h2>
      <div className="grid grid-cols-2 gap-2">
        {videos.map(src => (
          <video key={src} src={src} autoPlay muted loop playsInline preload="metadata" className={`w-full rounded-lg bg-muted object-cover ${videos.length === 1 ? "col-span-2 mx-auto max-h-[520px] w-auto" : "aspect-square"}`} />
        ))}
      </div>
    </section>
  );
});
