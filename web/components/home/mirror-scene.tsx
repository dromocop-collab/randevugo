"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import Link from "@/i18n/link";
import { useT } from "@/i18n/client";
import styles from "./scenes.module.css";

/** Buğulu salon aynası: parmakla "15:30" yazılır, ziyaretçi sildikçe arkadan boş koltuk çıkar. Buğu 2B tuvalde, fotoğraf düz <img>. */
type Point = [number, number];
const DIGITS: Point[][] = [
  [[-0.06, 0.28], [0.13, 0.03], [0.13, 1]],
  [[0.62, 0.02], [0.34, 0.02], [0.31, 0.44], [0.5, 0.38], [0.64, 0.52], [0.64, 0.8], [0.48, 1], [0.3, 0.9]],
  [[0.8, 0.34], [0.805, 0.345]],
  [[0.8, 0.76], [0.805, 0.765]],
  [[0.97, 0.06], [1.26, 0.03], [1.1, 0.42], [1.28, 0.56], [1.27, 0.86], [1.1, 1], [0.95, 0.9]],
  [[1.58, 0.02], [1.44, 0.24], [1.43, 0.74], [1.58, 1], [1.74, 0.76], [1.74, 0.24], [1.58, 0.02]],
];

export function MirrorScene() {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [clear, setClear] = useState(false);
  const [round, setRound] = useState(0);
  const wipe = useRef<() => void>(() => setClear(true));

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    const g = cv?.getContext("2d");
    if (!el || !cv || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fog = new Image();
    const probe = document.createElement("canvas");
    probe.width = 32;
    probe.height = 18;
    const pg = probe.getContext("2d", { willReadFrequently: true });
    let raf = 0;
    let ready = false;
    let done = false;
    let seen = false;
    let last: Point | null = null;
    let checked = 0;
    let dpr = 1;

    const paint = () => {
      if (!fog.naturalWidth || !cv.clientWidth) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
      const k = Math.max(cv.width / fog.naturalWidth, cv.height / fog.naturalHeight);
      const w = fog.naturalWidth * k;
      const h = fog.naturalHeight * k;
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.drawImage(fog, (cv.width - w) * 0.62, (cv.height - h) / 2, w, h);
      // İnce su zerreleri
      const count = Math.round((cv.width * cv.height) / 900);
      for (let i = 0; i < count; i++) {
        const r = (0.35 + Math.random() ** 4 * 2.6) * dpr;
        const x = Math.random() * cv.width;
        const y = Math.random() * cv.height;
        g.fillStyle = Math.random() < 0.5 ? "rgb(255 255 255 / .38)" : "rgb(70 62 50 / .13)";
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
      ready = true;
    };

    const rub = (a: Point, b: Point, size: number, strength: number) => {
      g.globalCompositeOperation = "destination-out";
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (size * 0.16)));
      for (let i = 1; i <= steps; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / steps;
        const y = a[1] + ((b[1] - a[1]) * i) / steps;
        const fade = g.createRadialGradient(x, y, size * 0.3, x, y, size);
        fade.addColorStop(0, `rgb(0 0 0 / ${strength})`);
        fade.addColorStop(1, "rgb(0 0 0 / 0)");
        g.fillStyle = fade;
        g.beginPath();
        g.arc(x, y, size, 0, 7);
        g.fill();
      }
    };

    const finish = () => {
      if (done) return;
      done = true;
      setClear(true);
    };
    const check = (now: number) => {
      if (!pg || now - checked < 260) return;
      checked = now;
      pg.clearRect(0, 0, 32, 18);
      pg.drawImage(cv, 0, 0, 32, 18);
      const data = pg.getImageData(0, 0, 32, 18).data;
      let open = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] < 120) open++;
      if (open / 576 > 0.46) finish();
    };

    // Parmakla yazılan saat, ardından harflerden süzülen damlalar
    const write = () => {
      const h = Math.min(cv.height * 0.34, (cv.width * 0.8) / 1.74);
      const ox = (cv.width - h * 1.74) / 2;
      const oy = cv.height * 0.3;
      const pen = h * 0.1;
      const at = (p: Point): Point => [ox + p[0] * h, oy + p[1] * h];
      const parts: Array<[Point, Point, number]> = [];
      let total = 0;
      for (const stroke of DIGITS) for (let i = 1; i < stroke.length; i++) {
        const a = at(stroke[i - 1]);
        const b = at(stroke[i]);
        const len = Math.max(pen, Math.hypot(b[0] - a[0], b[1] - a[1]));
        parts.push([a, b, len]);
        total += len;
      }
      const drips = [[0.16, 1.02], [0.5, 1], [1.12, 1.02], [1.6, 1.02]].map((p) => ({ x: at(p as Point)[0], y: at(p as Point)[1], v: 0, end: at(p as Point)[1] + h * (0.25 + Math.random() * 0.5) }));
      let index = 0;
      let used = 0;
      let before = 0;
      const frame = (now: number) => {
        if (done) return;
        const dt = before ? Math.min(40, now - before) : 16;
        before = now;
        let budget = still ? 1e9 : (total * dt) / 1900;
        while (budget > 0 && index < parts.length) {
          const [a, b, len] = parts[index];
          const go = Math.min(budget, len - used);
          const p = used / len;
          const q = (used + go) / len;
          rub([a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p], [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], pen, 0.75);
          used += go;
          budget -= go;
          if (used >= len - 0.01) { index++; used = 0; }
        }
        let busy = index < parts.length;
        if (!busy && !still) for (const d of drips) if (d.y < d.end) {
          busy = true;
          d.v = Math.min(d.v + 0.004 * dt, 1.1);
          const y = d.y + d.v * dt * 0.06 * dpr;
          rub([d.x, d.y], [d.x + Math.sin(y * 0.05) * 0.4, y], pen * 0.28, 0.5);
          d.y = y;
        }
        if (busy) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    const point = (event: PointerEvent): Point => {
      const r = cv.getBoundingClientRect();
      return [(event.clientX - r.left) * dpr, (event.clientY - r.top) * dpr];
    };
    const move = (event: PointerEvent) => {
      if (!ready || done) return;
      // Dokunmatikte parmak basılıyken, farede üzerinde gezerken siler
      const now = point(event);
      rub(last ?? now, now, Math.max(30, Math.min(66, cv.clientWidth * 0.075)) * dpr, 0.5);
      last = now;
      check(performance.now());
    };
    const leave = () => { last = null; };
    cv.addEventListener("pointermove", move, { passive: true });
    cv.addEventListener("pointerdown", move, { passive: true });
    cv.addEventListener("pointerleave", leave);
    cv.addEventListener("pointerup", leave);
    cv.addEventListener("pointercancel", leave);

    wipe.current = () => {
      if (!ready || still) { finish(); return; }
      cancelAnimationFrame(raf);
      let k = 0;
      let prev: Point = [0, cv.height * 0.15];
      const sweep = () => {
        k += 1 / 62;
        const row = Math.min(3.999, k * 4);
        const f = row % 1;
        const next: Point = [(Math.floor(row) % 2 ? 1 - f : f) * cv.width, cv.height * (0.14 + 0.24 * row)];
        rub(prev, next, cv.height * 0.2, 0.6);
        prev = next;
        if (k < 1) raf = requestAnimationFrame(sweep); else finish();
      };
      raf = requestAnimationFrame(sweep);
    };

    const start = () => { if (ready && seen) write(); };
    fog.onload = () => { paint(); start(); };
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      fog.src = "/images/sahne/bugu.webp";
    }, { rootMargin: "700px 0px" });
    const view = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      view.disconnect();
      seen = true;
      start();
    }, { threshold: 0.4 });
    near.observe(el);
    view.observe(el);
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      if (!ready || done) return;
      cancelAnimationFrame(raf);
      paint();
      start();
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      near.disconnect();
      view.disconnect();
      ro.disconnect();
      fog.onload = null;
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerdown", move);
      cv.removeEventListener("pointerleave", leave);
      cv.removeEventListener("pointerup", leave);
      cv.removeEventListener("pointercancel", leave);
    };
  }, [round]);

  return <section className={styles.section} aria-labelledby="home-mirror-title">
    <div className={styles.mirrorHead}>
      <h2 id="home-mirror-title">{t("Aynayı sil, yerini gör.")}</h2>
      <p>{t("Randevu saatin belliyse koltuk seni bekler. Parmağını aynada gezdir.")}</p>
    </div>
    <div ref={box} className={styles.mirror} data-clear={clear || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/sahne/ayna.webp" alt={t("Sıcak ışıklı bir salonda boş bekleyen deri berber koltuğu")} width={1600} height={891} loading="lazy" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
      <div className={styles.mirrorBar}>
        {clear
          ? <><Link href="/kesfet" className={styles.go}>{t("Uygun saatleri gör")} <ArrowRight size={17} aria-hidden="true" /></Link><button type="button" onClick={() => { setClear(false); setRound((n) => n + 1); }} aria-label={t("Aynayı yeniden buğula")}><RotateCcw size={18} aria-hidden="true" /></button></>
          : <button type="button" className={styles.wipe} onClick={() => wipe.current()}>{t("Benim için sil")}</button>}
      </div>
    </div>
  </section>;
}
