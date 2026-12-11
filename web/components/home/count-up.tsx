"use client";

import { useEffect, useRef } from "react";

/**
 * Gerçek sayıyı (sunucudan gelen) görünür alana girince 0'dan sayarak gösterir. Sunucu çıktısı ve JS'siz görünüm
 * son değerdir. İlk boyamada ekranda olan sayıya dokunulmaz (titreme olmasın); hareket azaltma açıksa sayılmaz.
 * Metin düğümü doğrudan güncellenir (her karede React render'ı yok). Rakamlar tabular-nums: kutu boyu değişmez.
 */
export function CountUp({ value, locale }: { value: number; locale: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = value.toLocaleString(locale);

  useEffect(() => {
    const el = ref.current;
    const node = el?.firstChild;
    if (!el || !node || node.nodeType !== Node.TEXT_NODE || value < 10) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    const format = new Intl.NumberFormat(locale);
    node.nodeValue = format.format(0);
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / 1100);
        node.nodeValue = format.format(Math.round(value * (1 - Math.pow(1 - progress, 4))));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    observer.observe(el);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); node.nodeValue = text; };
  }, [value, locale, text]);

  return <span ref={ref}>{text}</span>;
}
