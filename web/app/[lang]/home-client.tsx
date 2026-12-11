"use client";

import Link from "@/i18n/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, ChevronLeft, ChevronRight, Clock3, RefreshCw, Search, ShieldCheck, Sparkles, WifiOff, X } from "lucide-react";
import { SearchBar } from "@/components/discovery/search-bar";
import { FeaturedBusinessCard } from "@/components/home/featured-business-card";
import { CountUp } from "@/components/home/count-up";
import { MaskLine } from "@/components/home/mask-line";
import { listDynamicCategories, type DynamicCategory } from "@/features/categories/category-request-repository";
import { getDiscoveryFacets, getPopularBusinesses, searchBusinesses } from "@/features/discovery/search-repository";
import type { Business } from "@/types/business";
import { canonicalBusinessCategory } from "@/lib/business-categories";
import styles from "@/components/home/home.module.css";
import { categoryImageFor } from "@/components/marketing/category-catalog";
import { useIntlLocale, useT } from "@/i18n/client";
import { tk } from "@/i18n/config";

export type HomeCategory = { slug: string; label: string; emoji: string; tone: string; image?: string; description?: string };

export const DEFAULT_CATEGORIES: HomeCategory[] = [
  { slug: "kuafor", label: tk("Kuaför"), emoji: "✦", tone: "mint", image: "/images/categories/kuafor.webp", description: tk("Kesim, renklendirme ve bakım") },
  { slug: "berber", label: tk("Berber"), emoji: "✂", tone: "blue", image: "/images/categories/berber.webp", description: tk("Saç, sakal ve modern bakım") },
  { slug: "guzellik", label: tk("Güzellik"), emoji: "◇", tone: "rose", image: "/images/categories/guzellik.webp", description: tk("Cilt bakımı ve güzellik ritüelleri") },
  { slug: "spa", label: tk("Spa & Masaj"), emoji: "◌", tone: "sand", image: "/images/categories/spa.webp", description: tk("Rahatlama ve yenilenme") },
  { slug: "nail", label: tk("Nail Studio"), emoji: "◆", tone: "violet", image: "/images/categories/nail.webp", description: tk("Manikür, pedikür ve nail art") },
  { slug: "spor", label: tk("Spor & PT"), emoji: "↗", tone: "lime", image: "/images/categories/spor.webp", description: tk("Sana özel antrenman planları") },
  { slug: "saglik", label: tk("Sağlık"), emoji: "+", tone: "cyan", image: "/images/categories/saglik.webp", description: tk("Uzman sağlık hizmetleri") },
  { slug: "danismanlik", label: tk("Danışmanlık"), emoji: "◎", tone: "amber", image: "/images/categories/danismanlik.webp", description: tk("Doğru uzmanla yeni bir adım") },
  { slug: "veteriner", label: tk("Veteriner"), emoji: "♥", tone: "coral", image: "/images/categories/veteriner.webp", description: tk("Dostların için güvenilir bakım") },
  { slug: "yazilim", label: tk("Yazılım"), emoji: "</>", tone: "blue", image: "/images/categories/yazilim.webp", description: tk("Web, mobil ve dijital çözümler") },
];

/** Gerçek, yayında olan işletmelerden türetilen sayılar (sahte istatistik yok). */
export type HomeStats = { totalBusinesses: number; cityCount: number; categoryCounts: Record<string, number> };

export type HomeInitialData = { businesses: Business[]; cities: string[]; dynamicCategories: DynamicCategory[]; stats?: HomeStats | null };

const STATS_MIN_BUSINESSES = 12;
const QUICK_FALLBACK = ["kuafor", "berber", "guzellik", "nail", "spa"];

function mergeCategories(dynamic: DynamicCategory[]): HomeCategory[] {
  const known = new Set(DEFAULT_CATEGORIES.map((item) => item.slug));
  const additions = dynamic.flatMap((item: DynamicCategory) => {
    const slug = canonicalBusinessCategory(item.slug);
    if (known.has(slug)) return [];
    known.add(slug);
    return [{ slug, label: item.label, emoji: item.emoji || "•", tone: "mint", image: item.imageUrl || categoryImageFor(slug, item.label) }];
  });
  return [...DEFAULT_CATEGORIES, ...additions];
}

// Kaydırılabilir şeritlerin kenarı sert kesilmesin: devamı olan tarafta yumuşak solma gösterilir.
function updateRailEdges(rail: HTMLElement | null) {
  if (!rail) return;
  rail.dataset.atStart = String(rail.scrollLeft <= 8);
  rail.dataset.atEnd = String(rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8);
}

function formatCount(value: number, locale = "tr-TR") {
  return value.toLocaleString(locale);
}

/**
 * Ana sayfanın etkileşimli kısmı: hero arama alanı, kategori vitrini ve öne çıkan işletmeler.
 * initialData sunucuda hazırlanır: mağaza linkleri ilk HTML'de gelir (arama motorları görür), istemci tekrar yüklemez.
 * Başlık (intro) ve görsel (art) sunucuda çizilip buraya yuva olarak verilir.
 */
export function HomeInteractive({ initialData, intro, art }: { initialData?: HomeInitialData | null; intro?: ReactNode; art?: ReactNode }) {
  const t = useT();
  const intlLocale = useIntlLocale();
  const [popular, setPopular] = useState<Business[]>(initialData?.businesses ?? []);
  const [results, setResults] = useState<Business[]>([]);
  const [cities, setCities] = useState<string[]>(initialData?.cities ?? []);
  const [stats, setStats] = useState<HomeStats | null>(initialData?.stats ?? null);
  const [categories, setCategories] = useState<HomeCategory[]>(() => initialData ? mergeCategories(initialData.dynamicCategories) : DEFAULT_CATEGORIES);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(!initialData);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState("");
  const [lastQuery, setLastQuery] = useState<{ searchText: string; category: string; city: string }>({ searchText: "", category: "", city: "" });
  const categoryRailRef = useRef<HTMLDivElement>(null);
  const businessRailRef = useRef<HTMLDivElement>(null);

  function scrollRail(rail: HTMLDivElement | null, direction: -1 | 1) {
    if (!rail) return;
    rail.scrollBy({ left: direction * Math.max(240, rail.clientWidth * 0.85), behavior: "smooth" });
  }

  const loadHomepage = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [businesses, facets, dynamic] = await Promise.all([getPopularBusinesses(8), getDiscoveryFacets(), listDynamicCategories()]);
      setPopular(businesses);
      setCities(facets.cities);
      setStats({ totalBusinesses: facets.totalBusinesses, cityCount: facets.cities.length, categoryCounts: facets.categoryCounts });
      setCategories(mergeCategories(dynamic));
    } catch {
      setErrorMessage(tk("İşletmeler şu anda yüklenemedi. Bağlantını kontrol edip yeniden deneyebilirsin."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialData) return;
    queueMicrotask(() => { void loadHomepage(); });
  }, [initialData, loadHomepage]);

  function revealResults() {
    requestAnimationFrame(() => document.querySelector("#magazalar")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function runSearch(params: { searchText: string; category: string; city: string }) {
    setLoading(true); setErrorMessage(null); setSearched(true); setActiveCategory(params.category); setLastQuery(params);
    try { setResults(await searchBusinesses({ searchText: params.searchText, category: params.category || undefined, city: params.city || undefined })); }
    catch { setResults([]); setErrorMessage(tk("Arama şu anda tamamlanamadı. Lütfen yeniden dene.")); } finally { setLoading(false); }
    revealResults();
  }

  async function selectCategory(category: string) {
    const next = activeCategory === category ? "" : category;
    setActiveCategory(next);
    if (!next) { clearSearch(); return; }
    await runSearch({ searchText: "", category: next, city: "" });
  }

  function clearSearch() {
    setSearched(false); setResults([]); setActiveCategory(""); setErrorMessage(null);
  }

  const visibleBusinesses = useMemo(() => searched ? results : popular, [searched, results, popular]);
  const counts = stats?.categoryCounts ?? {};
  const categoryLabel = (slug: string) => { const label = categories.find((item) => item.slug === slug)?.label; return label ? t(label) : slug; };

  const quickCategories = useMemo(() => {
    const ranked = Object.entries(stats?.categoryCounts ?? {})
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([slug]) => slug)
      .filter((slug) => categories.some((item) => item.slug === slug));
    const merged = [...ranked, ...QUICK_FALLBACK.filter((slug) => !ranked.includes(slug))];
    return merged.slice(0, 5);
  }, [stats, categories]);

  const activeCategoryCount = Object.values(counts).filter((count) => count > 0).length;
  // Sayılar küçükken (lansman dönemi) güven rozetleri gösterilir; eşik aşılınca gerçek canlı sayılar.
  const hasStats = Boolean(stats && stats.totalBusinesses >= STATS_MIN_BUSINESSES);

  useEffect(() => {
    const sync = () => { updateRailEdges(categoryRailRef.current); updateRailEdges(businessRailRef.current); };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [categories, visibleBusinesses, loading]);

  return <>
    {/* ─── Hero ─── */}
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={styles.heroBackdrop} aria-hidden="true"><span className={styles.heroGrid} /><span className={`${styles.heroGlow} ${styles.glowA}`} /><span className={`${styles.heroGlow} ${styles.glowB}`} /></div>
      <div className={`${styles.wrap} ${styles.heroInner}`}>
        <div className={styles.heroCopy}>
          {intro}

          <div className={styles.searchCard} role="search" aria-label={t("İşletme ve hizmet ara")}>
            <div className={styles.searchHead}><span aria-hidden="true"><Search size={15} /></span><div><strong>{t("Randevuna buradan başla")}</strong><small>{t("Hizmet, işletme, kategori veya şehir seç")}</small></div></div>
            <SearchBar onSearch={runSearch} cities={cities} dynamicCategories={categories.slice(DEFAULT_CATEGORIES.length).map(item => ({ value: item.slug, label: item.label }))} className={styles.searchForm} />
          </div>

          <div className={styles.quick}>
            <span className={styles.quickLabel}><Sparkles size={13} aria-hidden="true" /> {t("Popüler")}</span>
            {quickCategories.map((slug) => <button key={slug} type="button" className={`${styles.quickChip} ${activeCategory === slug ? styles.quickChipActive : ""}`} onClick={() => selectCategory(slug)} aria-pressed={activeCategory === slug}>
              {categoryLabel(slug)}{hasStats && counts[slug] > 0 && <small>{formatCount(counts[slug], intlLocale)}</small>}
            </button>)}
          </div>

          {hasStats && stats ? <dl className={styles.stats} aria-label={t("SeninRandevun'da şu anda")}>
            <div><dt>{t("Yayında işletme")}</dt><dd><CountUp value={stats.totalBusinesses} locale={intlLocale} /></dd></div>
            <div><dt>{t("Şehir", { ctx: "sayac" })}</dt><dd><CountUp value={stats.cityCount} locale={intlLocale} /></dd></div>
            <div><dt>{t("Aktif kategori")}</dt><dd><CountUp value={activeCategoryCount} locale={intlLocale} /></dd></div>
          </dl> : <ul className={styles.trustRow} aria-label={t("Neden SeninRandevun")}>
            <li><BadgeCheck size={14} aria-hidden="true" /> {t("Müşteriler için ücretsiz")}</li>
            <li><ShieldCheck size={14} aria-hidden="true" /> {t("Güvenli randevu")}</li>
            <li><Clock3 size={14} aria-hidden="true" /> {t("7/24 online")}</li>
          </ul>}
        </div>
        {art}
      </div>
    </section>

    {/* ─── Kategori vitrini ─── */}
    <section className={styles.section} id="kategoriler" aria-labelledby="home-categories-title">
      <div className={styles.wrap}>
        <div className={styles.sectionHead} data-reveal="">
          <div><span className={styles.kicker}>{t("KATEGORİLER")}</span><h2 id="home-categories-title"><MaskLine>{t("Bugün neye ihtiyacın var?")}</MaskLine></h2><p>{t("Bir kategoriye dokun; o alandaki yayında işletmeleri hemen aşağıda gösterelim.")}</p></div>
          <div className={styles.headActions}>
            <div className={styles.arrows}><button type="button" onClick={() => scrollRail(categoryRailRef.current, -1)} aria-label={t("Önceki kategoriler")}><ChevronLeft size={18} /></button><button type="button" onClick={() => scrollRail(categoryRailRef.current, 1)} aria-label={t("Sonraki kategoriler")}><ChevronRight size={18} /></button></div>
            <Link href="/kategoriler" className={styles.textLink}>{t("Tüm kategoriler")} <ArrowRight size={15} /></Link>
          </div>
        </div>
      </div>
      <div ref={categoryRailRef} onScroll={(event) => updateRailEdges(event.currentTarget)} className={`${styles.rail} ${styles.categoryRail}`} data-at-start="true" data-at-end="false">
        {categories.slice(0, 16).map((category, index) => {
          const count = counts[category.slug] ?? 0;
          const active = activeCategory === category.slug;
          return <button key={category.slug} type="button" className={`${styles.categoryCard} ${active ? styles.categoryCardActive : ""}`} onClick={() => selectCategory(category.slug)} aria-pressed={active} style={{ "--i": index } as CSSProperties}>
            <span className={styles.categoryMedia}>
              {category.image ? <Image src={category.image} alt="" fill sizes="(max-width: 720px) 62vw, 260px" /> : <b aria-hidden="true">{category.emoji}</b>}
            </span>
            <span className={styles.categoryShade} aria-hidden="true" />
            <span className={styles.categoryCount}>{hasStats && count > 0 ? t("{formatted} işletme", { count, formatted: formatCount(count, intlLocale) }) : t("Keşfet")}</span>
            <span className={styles.categoryBody}>
              <strong>{t(category.label)}</strong>
              <em>{category.description ? t(category.description) : t("Yakınındaki uzmanları keşfet")}</em>
            </span>
            <span className={styles.categoryGo} aria-hidden="true">{active ? <X size={16} /> : <ArrowUpRight size={17} />}</span>
          </button>;
        })}
      </div>
    </section>

    {/* ─── Öne çıkanlar / arama sonuçları ─── */}
    <section className={`${styles.section} ${styles.businessSection}`} id="magazalar" aria-labelledby="home-business-title" aria-live="polite">
      <div className={styles.wrap}>
        <div className={styles.sectionHead}>
          <div>
            <span className={styles.kicker}>{searched ? t("ARAMA SONUÇLARI") : t("ÖNE ÇIKAN İŞLETMELER")}</span>
            <h2 id="home-business-title">{searched ? (loading ? t("Aranıyor…") : t("{count} eşleşme bulundu", { count: visibleBusinesses.length })) : t("Sevilen yerleri keşfet.")}</h2>
            {searched && !loading && <p>{[lastQuery.searchText && `“${lastQuery.searchText}”`, lastQuery.category && categoryLabel(lastQuery.category), lastQuery.city].filter(Boolean).join(" · ") || t("Tüm işletmeler")}</p>}
            {!searched && <p>{t("Müşterilerin en çok ilgilendiği, randevuya açık işletmeler.")}</p>}
          </div>
          <div className={styles.headActions}>
            {visibleBusinesses.length > 1 && !loading && <div className={styles.arrows}><button type="button" onClick={() => scrollRail(businessRailRef.current, -1)} aria-label={t("Önceki işletmeler")}><ChevronLeft size={18} /></button><button type="button" onClick={() => scrollRail(businessRailRef.current, 1)} aria-label={t("Sonraki işletmeler")}><ChevronRight size={18} /></button></div>}
            {searched ? <button type="button" className={styles.clearButton} onClick={clearSearch}><X size={14} /> {t("Aramayı temizle")}</button> : <Link href="/kesfet" className={styles.textLink}>{t("Tümünü keşfet")} <ArrowRight size={15} /></Link>}
          </div>
        </div>
      </div>

      {loading ? <div className={`${styles.rail} ${styles.businessRail}`} role="status" aria-label={t("İşletmeler yükleniyor")}>{[1, 2, 3, 4].map(item => <div key={item} className={styles.skeleton} />)}</div>
        : errorMessage ? <div className={styles.wrap}><div className={styles.empty}><WifiOff size={26} aria-hidden="true" /><h3>{t("Bağlantı kurulamadı.")}</h3><p>{t(errorMessage)}</p><button type="button" onClick={() => searched ? runSearch(lastQuery) : loadHomepage()}><RefreshCw size={14} /> {t("Yeniden dene")}</button></div></div>
        : visibleBusinesses.length > 0 ? <div ref={businessRailRef} onScroll={(event) => updateRailEdges(event.currentTarget)} className={`${styles.rail} ${styles.businessRail}`} data-at-start="true" data-at-end="false">
          {visibleBusinesses.slice(0, searched ? 24 : 8).map((business, index) => <FeaturedBusinessCard key={business.id} business={business} index={index} t={t} intlLocale={intlLocale} />)}
          {!searched && <Link href="/kesfet" className={styles.moreCard}><span><ArrowUpRight size={22} /></span><strong>{t("Daha fazla işletme")}</strong><small>{t("Şehrine ve kategorine göre keşfet")}</small></Link>}
        </div>
        : <div className={styles.wrap}><div className={styles.empty}><Search size={26} aria-hidden="true" /><h3>{t("Şimdilik eşleşme bulamadık.")}</h3><p>{t("Başka bir kategori, hizmet veya şehir deneyebilirsin.")}</p><button type="button" onClick={clearSearch}>{t("Öne çıkanlara dön")}</button></div></div>}
    </section>
  </>;
}
