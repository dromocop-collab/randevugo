"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Check } from "lucide-react";
import Link from "@/i18n/link";
import { useT } from "@/i18n/client";
import styles from "./scenes.module.css";

/** Aynı kadrajdan çekilmiş gündüz / akşam / gece dükkânı. Saat çubuğu ışığı değiştirir; dükkân kapanınca da randevu alınır. */
const FIRST = 9 * 60;
const LAST = 25 * 60;
const CLOSING = 20 * 60;
const smooth = (a: number, b: number, v: number) => {
  const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function DayNightScene() {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [minute, setMinute] = useState(FIRST + 90);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const from = FIRST + 90;
      const to = 23 * 60 + 40;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setMinute(to); return; }
      let start = 0;
      const frame = (now: number) => {
        if (touched.current) return;
        start ||= now;
        const k = Math.min(1, (now - start) / 5200);
        setMinute(Math.round((from + (to - from) * smooth(0, 1, k)) / 5) * 5);
        if (k < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  const open = minute < CLOSING;
  return <section className={styles.section} aria-labelledby="home-night-title">
    <div ref={box} className={styles.shop} style={{ "--dusk": smooth(16.8 * 60, 19.4 * 60, minute), "--night": smooth(20.2 * 60, 22 * 60, minute), "--fill": `${((minute - FIRST) / (LAST - FIRST)) * 100}%` } as CSSProperties}>
      <div className={styles.shopPhoto}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/sahne/dukkan-gunduz.webp" alt={t("Yeşil cepheli küçük bir kuaför dükkânı")} width={1600} height={900} loading="lazy" decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.dusk} src="/images/sahne/dukkan-aksam.webp" alt="" width={1600} height={900} loading="lazy" decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.night} src="/images/sahne/dukkan-gece.webp" alt="" width={1600} height={900} loading="lazy" decoding="async" />
      </div>
      <div className={styles.booked} data-on={minute >= 22 * 60 || undefined} aria-hidden="true">
        <span><Check size={17} strokeWidth={3} /></span>
        <p><b>{t("Randevun onaylandı")}</b>{t("Örnek: yarın 11:00, saç kesimi")}</p>
      </div>
      <div className={styles.shopPanel}>
        <div className={styles.shopCopy}>
          <h2 id="home-night-title">{t("Dükkân kapanır, randevu kapanmaz.")}</h2>
          <p>{t("Aklına gece de gelse yerini ayırt. Aramak için sabahı beklemezsin.")}</p>
        </div>
        <div className={styles.dial}>
          <output className={styles.clock} htmlFor="home-night-range">{clock(minute)}</output>
          <p className={styles.state}><span data-closed={!open || undefined}>{open ? t("Dükkân açık") : t("Dükkân kapalı")}</span><span>{t("Online randevu açık")}</span></p>
          <input
            id="home-night-range"
            type="range"
            min={FIRST}
            max={LAST}
            step={5}
            value={minute}
            aria-label={t("Günün saati")}
            aria-valuetext={clock(minute)}
            onPointerDown={() => { touched.current = true; }}
            onChange={(event) => { touched.current = true; setMinute(Number(event.target.value)); }}
          />
          <Link href="/kesfet" className={styles.go}>{t("Şimdi randevu bul")} <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
  </section>;
}
