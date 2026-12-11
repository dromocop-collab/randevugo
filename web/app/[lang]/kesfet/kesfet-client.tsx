"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "@/i18n/link";
import { useRouter } from "@/i18n/navigation";
import Image, { getImageProps } from "next/image";
import { preload } from "react-dom";
import { BadgeCheck, Check, ChevronDown, ChevronRight, Clock3, Heart, History, LoaderCircle, LocateFixed, MapPin, RefreshCw, Scale, Search, SlidersHorizontal, Sparkles, Star, TrendingUp, X, Zap } from "lucide-react";
import { getDiscoveryFacets, searchBusinesses, type BusinessSearchResult, type DiscoveryFacets } from "@/features/discovery/search-repository";
import { listDynamicCategories, type DynamicCategory } from "@/features/categories/category-request-repository";
import { addFavoriteBusiness, listFavoriteBusinesses, removeFavoriteBusiness } from "@/features/customers/favorite-repository";
import { useAuth } from "@/hooks/use-auth";
import { RoviMascot } from "@/components/brand/rovi-mascot";
import type { Business } from "@/types/business";
import { canonicalBusinessCategory } from "@/lib/business-categories";
import { categoryImageFor } from "@/components/marketing/category-catalog";
import { tk } from "@/i18n/config";
import { useIntlLocale, useT } from "@/i18n/client";
import { SuggestBusinessForm } from "@/features/discovery/suggest-business-form";
import { DISCOVER_FILTER_ATTR, hasDiscoverFilterParams } from "./filter-params";
import styles from "./discover.module.css";

interface DiscoveryCategory {
  value: string;
  label: string;
  icon: string;
  imageUrl?: string;
}

type SortKey = "recommended" | "distance" | "rating" | "reviews" | "name";
type Point = { lat: number; lng: number };

/** Kuş uçuşu mesafe (km). Sunucudaki functions/src/geo-domain.ts distanceKm ile aynı. */
function distanceKm(a: Point, b: Point) {
  const rad = (value: number) => (value * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function distanceText(km: number, intlLocale: string) {
  return km < 1 ? `${Math.max(50, Math.round(km * 1000 / 50) * 50)} m` : `${km.toLocaleString(intlLocale, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

const DEFAULT_CATEGORIES: DiscoveryCategory[] = [
  { value: "", label: tk("Tümü"), icon: "✨" },
  { value: "kuafor", label: tk("Kuaför"), icon: "💇" },
  { value: "berber", label: tk("Berber"), icon: "💈" },
  { value: "guzellik", label: tk("Güzellik Merkezi"), icon: "💅" },
  { value: "spa", label: tk("Spa"), icon: "🧖" },
  { value: "nail", label: tk("Nail Studio"), icon: "💎" },
  { value: "spor", label: tk("Spor / PT"), icon: "🏋️" },
  { value: "saglik", label: tk("Sağlık"), icon: "🩺" },
  { value: "danismanlik", label: tk("Danışmanlık"), icon: "📋" },
  { value: "veteriner", label: tk("Veteriner"), icon: "🐾" },
  { value: "yazilim", label: tk("Yazılım"), icon: "💻" },
  { value: "egitim", label: tk("Eğitim"), icon: "📚" },
  { value: "servis", label: tk("Servis / Teknik"), icon: "🔧" },
  { value: "diger", label: tk("Diğer"), icon: "📦" },
];

const CATEGORY_VISUALS: Record<string, string> = {
  kuafor: "/images/categories/kuafor.webp",
  berber: "/images/categories/berber.webp",
  guzellik: "/images/categories/guzellik.webp",
  spa: "/images/categories/spa.webp",
  nail: "/images/categories/nail.webp",
  spor: "/images/categories/spor.webp",
  saglik: "/images/categories/saglik.webp",
  danismanlik: "/images/categories/danismanlik.webp",
  veteriner: "/images/categories/veteriner.webp",
  yazilim: "/images/categories/yazilim.webp",
  egitim: "/images/categories/egitim-v2.webp",
  servis: "/images/categories/servis-v2.webp",
  diger: "/images/categories/diger-v2.webp",
};

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recommended", label: tk("Önerilen") },
  { value: "distance", label: tk("En yakın") },
  { value: "rating", label: tk("En yüksek puan") },
  { value: "reviews", label: tk("En çok yorum") },
  { value: "name", label: tk("A → Z") },
];

// Arama verisi Türkçe olduğu için aranan terim Türkçe kalır; yalnızca görünen etiket çevrilir.
const POPULAR_SEARCHES = [tk("Saç kesimi"), tk("Manikür"), tk("Cilt bakımı"), tk("Sakal"), tk("Masaj"), tk("Kaş tasarımı")];
const RECENT_KEY = "sr_discover_recent";
const COMPARE_KEY = "seninrandevun-compare";
const EMPTY_FACETS: DiscoveryFacets = { categoryCounts: {}, categoryCovers: {}, cities: [], totalBusinesses: 0 };

function readRecent(): string[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]") as unknown;
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 6) : [];
  } catch { return []; }
}

function writeRecent(list: string[]) {
  try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6))); } catch { /* depolama kapalı olabilir */ }
}

function cx(...names: (string | false | null | undefined)[]) {
  return names.filter(Boolean).join(" ");
}

const noopSubscribe = () => () => {};

export function DiscoverInteractive({ initialResults = [] }: { initialResults?: BusinessSearchResult[] }) {
  const t = useT();
  const { user } = useAuth();
  const router = useRouter();
  const [results, setResults] = useState<BusinessSearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [facets, setFacets] = useState<DiscoveryFacets>(EMPTY_FACETS);
  const [hasLoaded, setHasLoaded] = useState(false);
  // Sunucudan gelen ilk sonuçlar yalnız filtresiz açılışta ve istemcinin ilk sorgusu bitene kadar gösterilir.
  // Hidrasyonda sunucu değeri (false) kullanılır; filtreli adreste hemen ardından iskelete geçilir.
  const urlHasFilters = useSyncExternalStore(noopSubscribe, () => hasDiscoverFilterParams(window.location.search), () => false);
  const showInitial = !hasLoaded && !urlHasFilters && initialResults.length > 0;
  // Sunucu HTML'inde yalnız ilk kartın kapağı iner; diğer kapak/logolar hidrasyondan sonra (bant genişliği LCP'ye kalsın).
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [sort, setSort] = useState<SortKey>("recommended");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [resultLimit, setResultLimit] = useState(24);
  const [urlReady, setUrlReady] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [stuck, setStuck] = useState(false);
  // Konum yalnız bu oturumda bellekte tutulur; URL'ye ve sunucuya gönderilmez.
  const [near, setNear] = useState<Point | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsHeadRef = useRef<HTMLDivElement>(null);

  // URL → filtreler (paylaşılabilir keşif linkleri)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedSearch = params.get("q");
    const requestedSort = params.get("sort");
    queueMicrotask(() => {
      if (params.get("category")) setCategory(params.get("category") ?? "");
      if (requestedSearch) { const safe = requestedSearch.slice(0, 100); setKeyword(safe); setDebouncedKeyword(safe.trim()); }
      if (params.get("city")) setCity(params.get("city") ?? "");
      if (["recommended", "rating", "reviews", "name"].includes(requestedSort ?? "")) setSort(requestedSort as SortKey);
      if (params.get("verified") === "1") setVerifiedOnly(true);
      setRecent(readRecent());
      setUrlReady(true);
    });
  }, []);

  // Filtreler → URL
  useEffect(() => {
    if (!urlReady) return;
    const params = new URLSearchParams(window.location.search);
    const setOrDelete = (key: string, value: string) => value ? params.set(key, value) : params.delete(key);
    setOrDelete("q", debouncedKeyword);
    setOrDelete("category", category);
    setOrDelete("city", city);
    setOrDelete("sort", sort === "recommended" || sort === "distance" ? "" : sort);
    setOrDelete("verified", verifiedOnly ? "1" : "");
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${params.size ? `?${params.toString()}` : ""}`);
  }, [category, city, debouncedKeyword, sort, urlReady, verifiedOnly]);

  // Karşılaştırma listesi cihazda saklanır
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(COMPARE_KEY) ?? "[]") as unknown;
      if (Array.isArray(saved)) queueMicrotask(() => setCompareIds(saved.filter((id): id is string => typeof id === "string").slice(0, 3)));
    } catch { /* bozuk tercih yok sayılır */ }
  }, []);
  useEffect(() => { try { window.localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds)); } catch { /* depolama kapalı olabilir */ } }, [compareIds]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedKeyword(keyword.trim()), 260);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  // "/" veya ⌘K ile aramaya odaklan
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.key === "/" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) &&
        !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement) && !(event.target instanceof HTMLSelectElement)) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  // Yapışkan arama çubuğu başlığın hemen altında durur
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".marketing-header");
    const apply = () => rootRef.current?.style.setProperty("--sticky-top", `${(header?.offsetHeight ?? 64) + 8}px`);
    apply();
    window.addEventListener("resize", apply);
    const sentinel = sentinelRef.current;
    const observer = sentinel ? new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), { rootMargin: `-${(header?.offsetHeight ?? 64) + 9}px 0px 0px 0px` }) : null;
    if (sentinel && observer) observer.observe(sentinel);
    return () => { window.removeEventListener("resize", apply); observer?.disconnect(); };
  }, []);

  useEffect(() => {
    listDynamicCategories().then((dynamic: DynamicCategory[]) => {
      const existing = new Set(DEFAULT_CATEGORIES.map((item) => item.value));
      const merged = [...DEFAULT_CATEGORIES.filter((item) => item.value !== "diger")];
      dynamic.forEach((item) => {
        const slug = canonicalBusinessCategory(item.slug);
        if (!existing.has(slug)) { existing.add(slug); merged.push({ value: slug, label: item.label, icon: item.emoji || "•", imageUrl: item.imageUrl || categoryImageFor(slug, item.label) }); }
      });
      merged.push(DEFAULT_CATEGORIES[DEFAULT_CATEGORIES.length - 1]);
      setCategories(merged);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    getDiscoveryFacets()
      .then((next) => { if (!cancelled) setFacets(next); })
      .catch(() => { if (!cancelled) setFacets(EMPTY_FACETS); });
    return () => { cancelled = true; };
  }, []);

  // Giriş yapan kullanıcının favorileri kalp durumunu belirler
  useEffect(() => {
    if (!user) { queueMicrotask(() => setFavoriteIds(new Set())); return; }
    let cancelled = false;
    listFavoriteBusinesses(user.uid)
      .then((rows) => { if (!cancelled) setFavoriteIds(new Set(rows.map((row) => row.businessId))); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) { setLoading(true); setLoadError(false); } });
    searchBusinesses({ searchText: debouncedKeyword || undefined, category: category || undefined, city: city || undefined, maxResults: resultLimit })
      .then((rows) => { if (!cancelled) setResults(rows); })
      .catch(() => { if (!cancelled) { setResults([]); setLoadError(true); } })
      .finally(() => { if (!cancelled) { setLoading(false); setHasLoaded(true); } });
    return () => { cancelled = true; };
  }, [debouncedKeyword, category, city, resultLimit, retryKey]);

  // Bilgi amaçlı: son aramalar yalnızca bu cihazda tutulur
  useEffect(() => {
    if (debouncedKeyword.length < 2) return;
    const timer = window.setTimeout(() => {
      setRecent((current) => {
        const next = [debouncedKeyword, ...current.filter((item) => item.toLocaleLowerCase("tr") !== debouncedKeyword.toLocaleLowerCase("tr"))].slice(0, 6);
        writeRecent(next);
        return next;
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [debouncedKeyword]);

  function revealResults() {
    window.requestAnimationFrame(() => {
      const target = resultsHeadRef.current;
      if (!target) return;
      const offset = (document.querySelector<HTMLElement>(".marketing-header")?.offsetHeight ?? 64) + 90;
      window.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset), behavior: "smooth" });
    });
  }

  function applySearch(value: string) {
    setKeyword(value);
    setDebouncedKeyword(value.trim());
    setResultLimit(24);
    setSearchFocused(false);
    searchInputRef.current?.blur();
    revealResults();
  }

  function selectCategory(value: string) {
    setCategory((current) => current === value ? "" : value);
    setResultLimit(24);
  }

  function locate() {
    if (near) {
      setNear(null);
      setSort((current) => current === "distance" ? "recommended" : current);
      return;
    }
    if (!("geolocation" in navigator)) { setLocateError(tk("Tarayıcın konum özelliğini desteklemiyor. Filtrele'den şehir seçebilirsin.")); return; }
    setLocating(true);
    setLocateError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setNear({ lat: position.coords.latitude, lng: position.coords.longitude });
        setSort("distance");
        setCity("");
        setResultLimit(100);
        setLocating(false);
        revealResults();
      },
      (error) => {
        setLocating(false);
        setLocateError(error.code === error.PERMISSION_DENIED
          ? tk("Konum izni verilmedi. Tarayıcı ayarlarından izin verebilir ya da Filtrele'den şehir seçebilirsin.")
          : tk("Konumun alınamadı. Biraz sonra tekrar dene ya da Filtrele'den şehir seçebilirsin."));
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  }

  function clearFilters() {
    setNear(null);
    setKeyword(""); setDebouncedKeyword(""); setCategory(""); setCity(""); setVerifiedOnly(false); setSort("recommended"); setResultLimit(24);
  }

  async function toggleFavorite(business: Business) {
    if (!user) { router.push(`/musteri/giris?next=${encodeURIComponent("/kesfet")}`); return; }
    const isFavorite = favoriteIds.has(business.id);
    setFavoriteIds((current) => { const next = new Set(current); if (isFavorite) next.delete(business.id); else next.add(business.id); return next; });
    try {
      if (isFavorite) await removeFavoriteBusiness(user.uid, business.id);
      else await addFavoriteBusiness(user.uid, business);
    } catch {
      setFavoriteIds((current) => { const next = new Set(current); if (isFavorite) next.add(business.id); else next.delete(business.id); return next; });
    }
  }

  function toggleCompare(id: string) {
    setCompareIds((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length < 3 ? [...current, id] : current);
  }

  // İlk sorgu bitince sunucu işareti kalkar (filtreli açılışta sunucu kartlarını gizleyen CSS).
  useEffect(() => {
    if (hasLoaded) document.documentElement.removeAttribute(DISCOVER_FILTER_ATTR);
  }, [hasLoaded]);

  const visibleResults = useMemo(() => {
    const source = showInitial ? initialResults : results;
    const rows = verifiedOnly ? source.filter((business) => business.isVerified) : [...source];
    const score = (business: Business) => (business.rating ?? 0) * 18 + Math.log10((business.reviewCount ?? 0) + 1) * 8 + (business.isVerified ? 6 : 0) + (business.coverUrl ? 2 : 0);
    if (sort === "recommended" || (sort === "distance" && !near)) rows.sort((a, b) => score(b) - score(a));
    if (sort === "distance" && near) {
      // Konumu olan işletmeler mesafeye göre, olmayanlar sonda (önerilen sırayla).
      const km = (business: Business) => business.geo ? distanceKm(near, business.geo) : Number.POSITIVE_INFINITY;
      rows.sort((a, b) => km(a) - km(b) || score(b) - score(a));
    }
    if (sort === "rating") rows.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    if (sort === "reviews") rows.sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    if (sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name, "tr"));
    return rows;
  }, [results, sort, verifiedOnly, near, showInitial, initialResults]);

  const availableCategories = useMemo(
    () => categories.filter((item) => item.value === "" || (facets.categoryCounts[item.value] ?? 0) > 0 || item.value === category),
    [categories, facets.categoryCounts, category]
  );
  const categoryLabel = (value: string) => t(categories.find((item) => item.value === value)?.label ?? value);
  const sheetFilterCount = Number(Boolean(city)) + Number(verifiedOnly) + Number(sort !== "recommended");
  const anyFilter = Boolean(debouncedKeyword || category || city || verifiedOnly || sort !== "recommended");
  const initialLoading = loading && !hasLoaded && !showInitial;
  const refreshing = loading && hasLoaded;
  const compared = useMemo(() => compareIds.map((id) => results.find((item) => item.id === id)).filter((item): item is Business => Boolean(item)), [compareIds, results]);
  const showSuggest = searchFocused && keyword.trim().length === 0 && (recent.length > 0 || POPULAR_SEARCHES.length > 0);

  return (
    <div ref={rootRef} className={styles.page}>
      <div ref={sentinelRef} aria-hidden="true" />

      {/* ── Yapışkan arama + filtre ── */}
      <div className={cx(styles.stickyBar, stuck && styles.stuck)}>
        <div className={styles.searchRow}>
          <form
            className={styles.search}
            role="search"
            onSubmit={(event) => { event.preventDefault(); applySearch(keyword); }}
          >
            <Search size={20} aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              enterKeyHint="search"
              placeholder={t("Hizmet, işletme veya semt ara")}
              aria-label={t("Hizmet, işletme veya semt ara")}
              value={keyword}
              maxLength={100}
              autoComplete="off"
              onChange={(event) => { setKeyword(event.target.value); setResultLimit(24); }}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
            />
            {keyword ? (
              <button type="button" className={styles.iconBtn} onClick={() => { setKeyword(""); searchInputRef.current?.focus(); }} aria-label={t("Aramayı temizle")}><X size={16} /></button>
            ) : <kbd className={styles.kbd} aria-hidden="true">⌘K</kbd>}
            {showSuggest && (
              <div className={styles.suggest} onMouseDown={(event) => event.preventDefault()}>
                {recent.length > 0 && <>
                  <div className={styles.suggestTitle}><span>{t("SON ARAMALARIN")}</span><button type="button" onClick={() => { setRecent([]); writeRecent([]); }}>{t("Temizle")}</button></div>
                  <div className={styles.suggestList}>{recent.map((item) => <button key={item} type="button" className={styles.suggestChip} onClick={() => applySearch(item)}><History size={13} /> {item}</button>)}</div>
                </>}
                <div className={styles.suggestTitle}><span>{t("POPÜLER")}</span></div>
                <div className={styles.suggestList}>{POPULAR_SEARCHES.map((item) => <button key={item} type="button" className={styles.suggestChip} onClick={() => applySearch(item)}><TrendingUp size={13} /> {t(item)}</button>)}</div>
              </div>
            )}
          </form>
          <button type="button" className={styles.filterBtn} onClick={() => setSheetOpen(true)} aria-label={sheetFilterCount ? t("Filtrele, {count} aktif", { count: sheetFilterCount }) : t("Filtrele")}>
            <SlidersHorizontal size={20} /><span>{t("Filtrele")}</span>
            {sheetFilterCount > 0 && <>{" "}<i className={styles.filterCount}>{sheetFilterCount}</i></>}
          </button>
        </div>

        {/* Kategori çipleri */}
        <div className={styles.chipsWrap}>
          <div className={styles.chips} role="tablist" aria-label={t("Kategoriler")}>
            {availableCategories.map((item) => {
              const active = category === item.value;
              const count = item.value ? (facets.categoryCounts[item.value] ?? 0) : facets.totalBusinesses;
              const visual = item.imageUrl || facets.categoryCovers?.[item.value] || CATEGORY_VISUALS[item.value];
              return (
                <button key={item.value || "all"} type="button" role="tab" aria-selected={active} className={cx(styles.chip, active && styles.chipActive)} onClick={() => { if (item.value) selectCategory(item.value); else setCategory(""); }}>
                  <span className={styles.chipMedia}>{visual ? <Image src={visual} alt="" fill sizes="34px" /> : item.icon}</span>
                  {t(item.label)}
                  {count > 0 && <small>{count}</small>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hızlı kısayollar */}
      <div className={styles.quick}>
        <button type="button" className={cx(styles.quickBtn, styles.quickNear, near && styles.quickOn)} onClick={locate} aria-pressed={Boolean(near)} disabled={locating}>
          {locating ? <LoaderCircle size={14} className={styles.spin} /> : <LocateFixed size={14} />} {near ? t("Yakınımdakiler açık") : locating ? t("Konum alınıyor…") : t("Yakınımdaki işletmeler")}
          {near ? <X size={12} /> : null}
        </button>
        <button type="button" className={cx(styles.quickBtn, sort === "rating" && styles.quickOn)} onClick={() => setSort((current) => current === "rating" ? "recommended" : "rating")}><Star size={14} /> {t("En yüksek puan")}</button>
        <button type="button" className={cx(styles.quickBtn, verifiedOnly && styles.quickOn)} onClick={() => setVerifiedOnly((value) => !value)}><BadgeCheck size={14} /> {t("Doğrulanmış")}</button>
        <Link href="/simdi-musait" className={styles.quickBtn}><Zap size={14} /> {t("Şimdi müsait")}</Link>
        <Link href="/siram" className={styles.quickBtn}><Clock3 size={14} /> {t("Canlı sıra")}</Link>
      </div>

      {locateError ? <p className={styles.locateError} role="status"><MapPin size={14} /> {t(locateError)}</p> : null}

      {/* Sonuç başlığı */}
      <div ref={resultsHeadRef} className={styles.resultsHead}>
        <div>
          <h2>{near ? (category ? t("Yakınındaki {category} işletmeleri", { category: categoryLabel(category) }) : t("Yakınındaki işletmeler")) : category ? categoryLabel(category) : debouncedKeyword ? `“${debouncedKeyword}”` : t("Sana uygun yerler")}</h2>
          <p className={cx(styles.live, refreshing && styles.busy)} aria-live="polite"><i /> {loadError ? t("Bağlantı sorunu") : initialLoading || refreshing ? t("Eşleştiriliyor…") : `${t("{count} işletme", { count: visibleResults.length })}${city ? ` · ${city}` : ""}`}</p>
        </div>
        <div className={styles.sortInline} role="radiogroup" aria-label={t("Sıralama")}>
          {SORT_OPTIONS.filter((option) => option.value !== "distance" || near).map((option) => <button key={option.value} type="button" role="radio" aria-checked={sort === option.value} className={cx(sort === option.value && styles.sortOn)} onClick={() => setSort(option.value)}>{t(option.label)}</button>)}
        </div>
      </div>

      {anyFilter && (
        <div className={styles.activeRow}>
          {debouncedKeyword && <button type="button" className={styles.activeTag} onClick={() => { setKeyword(""); setDebouncedKeyword(""); }}>“{debouncedKeyword}” <X size={12} /></button>}
          {category && <button type="button" className={styles.activeTag} onClick={() => setCategory("")}>{categoryLabel(category)} <X size={12} /></button>}
          {city && <button type="button" className={styles.activeTag} onClick={() => setCity("")}><MapPin size={12} /> {city} <X size={12} /></button>}
          {verifiedOnly && <button type="button" className={styles.activeTag} onClick={() => setVerifiedOnly(false)}><BadgeCheck size={12} /> {t("Doğrulanmış")} <X size={12} /></button>}
          {sort !== "recommended" && <button type="button" className={styles.activeTag} onClick={() => setSort("recommended")}>{t(SORT_OPTIONS.find((item) => item.value === sort)?.label ?? "")} <X size={12} /></button>}
          <button type="button" className={styles.clearAll} onClick={clearFilters}>{t("Tümünü temizle")}</button>
        </div>
      )}

      {/* Sonuçlar */}
      {initialLoading ? (
        <div className={styles.grid} role="status" aria-label={t("İşletmeler yükleniyor")}>{Array.from({ length: 6 }).map((_, index) => <div key={index} className={styles.skeleton}><i /><i /><i /><i /></div>)}</div>
      ) : loadError ? (
        <div className={styles.empty}>
          <RoviMascot size={120} mood="thinking" alt={t("Rovi bağlantıyı kontrol ediyor")} />
          <h3>{t("İşletmelere ulaşamadık")}</h3>
          <p>{t("Bağlantını kontrol edip yeniden deneyebilirsin.")}</p>
          <div className={styles.emptyActions}><button type="button" className={cx(styles.pill, styles.pillPrimary)} onClick={() => setRetryKey((value) => value + 1)}><RefreshCw size={15} /> {t("Yeniden dene")}</button></div>
        </div>
      ) : visibleResults.length === 0 ? (
        <div className={styles.empty}>
          <RoviMascot size={120} mood="thinking" alt={t("Rovi arıyor")} />
          <h3>{t("Bu aramada sonuç çıkmadı")}</h3>
          <p>{t("Farklı bir hizmet adı dene ya da filtreleri gevşet. Rovi'nin önerileri:")}</p>
          <div className={styles.emptyActions}>
            {anyFilter && <button type="button" className={cx(styles.pill, styles.pillPrimary)} onClick={clearFilters}>{t("Filtreleri temizle")}</button>}
            {POPULAR_SEARCHES.slice(0, 3).map((item) => <button key={item} type="button" className={styles.pill} onClick={() => applySearch(item)}>{t(item)}</button>)}
          </div>
          <div className={styles.suggest}>
            <h4>{t("Aradığın işletme burada yok mu?")}</h4>
            <p>{t("Adını yaz, onlara biz ulaşalım.")}</p>
            <SuggestBusinessForm key={city} initialCity={city} />
          </div>
        </div>
      ) : (
        <>
        {showInitial && <div className={cx(styles.grid, styles.initialSkeleton)} aria-hidden="true">{Array.from({ length: 6 }).map((_, index) => <div key={index} className={styles.skeleton}><i /><i /><i /><i /></div>)}</div>}
        <div className={cx(styles.grid, refreshing && styles.refreshing, showInitial && styles.initialCards)}>
          {visibleResults.map((business, index) => (
            <BusinessResultCard
              key={business.id}
              business={business}
              index={index}
              priority={index === 0}
              deferImages={!isClient}
              categoryLabel={categoryLabel(business.category)}
              distance={near && business.geo ? { km: distanceKm(near, business.geo), approximate: business.geo.precision === "district" || business.geo.precision === "city" } : null}
              favorite={favoriteIds.has(business.id)}
              compared={compareIds.includes(business.id)}
              compareFull={compareIds.length >= 3}
              onFavorite={() => void toggleFavorite(business)}
              onCompare={() => toggleCompare(business.id)}
            />
          ))}
        </div>
        </>
      )}

      {!initialLoading && !loadError && results.length >= resultLimit && resultLimit < 100 && (
        <div className={styles.more}><button type="button" className={styles.pill} onClick={() => setResultLimit((current) => Math.min(100, current + 24))}>{t("Daha fazla göster")} <ChevronDown size={15} /></button></div>
      )}

      {compareIds.length > 0 && <div className="compare-dock"><div><span><Scale size={18} /></span><div><b>{t("Karşılaştırma listen")}</b><small>{t("{count}/3 işletme seçildi", { count: compareIds.length })}</small></div></div><div className="compare-dock-items">{compareIds.map((id) => { const item = results.find((business) => business.id === id); return <span key={id}>{item?.name ?? t("Seçili işletme")}<button type="button" onClick={() => toggleCompare(id)} aria-label={t("Karşılaştırmadan çıkar")}><X size={12} /></button></span>; })}</div><button type="button" onClick={() => setComparisonOpen(true)} disabled={compared.length < 2}>{t("Karşılaştır")} <ChevronRight size={15} /></button></div>}
      {comparisonOpen && <ComparisonModal businesses={compared} onClose={() => setComparisonOpen(false)} onRemove={toggleCompare} />}

      {sheetOpen && (
        <FilterSheet
          cities={facets.cities}
          city={city}
          sort={sort}
          verifiedOnly={verifiedOnly}
          resultCount={visibleResults.length}
          onApply={(next) => { setCity(next.city); setSort(next.sort); setVerifiedOnly(next.verifiedOnly); setResultLimit(24); setSheetOpen(false); revealResults(); }}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  );
}

// Izgara: telefonda tek sütun (px-4), 640+ iki, 1024+ üç, 1280+ dört sütun (max-w-7xl, lg:px-8).
const COVER_SIZES = "(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) calc(50vw - 25px), (max-width: 1279px) calc(33vw - 33px), 290px";

function BusinessResultCard({ business, index, priority, deferImages, categoryLabel, distance, favorite, compared, compareFull, onFavorite, onCompare }: {
  business: BusinessSearchResult;
  index: number;
  /** İlk kart: telefonda LCP görseli. Telefon için <link rel=preload> + yüksek öncelik. */
  priority: boolean;
  /** Sunucu/hidrasyon çizimi: ilk kartın kapağı dışındaki görseller sonra yüklenir. */
  deferImages: boolean;
  categoryLabel: string;
  distance: { km: number; approximate: boolean } | null;
  favorite: boolean;
  compared: boolean;
  compareFull: boolean;
  onFavorite: () => void;
  onCompare: () => void;
}) {
  const t = useT();
  const intlLocale = useIntlLocale();
  const rating = business.rating ?? 0;
  const reviews = business.reviewCount ?? 0;
  const location = [business.district, business.city].filter(Boolean).join(", ");
  const showCover = Boolean(business.coverUrl) && (priority || !deferImages);
  if (priority && business.coverUrl) {
    // Telefonda (tek sütun) ilk kart LCP öğesi: görsel HTML'in başında istenir. Masaüstünde LCP Rovi görseli; ona dokunmaz.
    const { props } = getImageProps({ src: business.coverUrl, alt: "", fill: true, sizes: COVER_SIZES });
    preload(props.src, { as: "image", fetchPriority: "high", imageSrcSet: props.srcSet, imageSizes: props.sizes, media: "(max-width: 639px)" });
  }
  return (
    <article className={cx(styles.card, priority && styles.cardPriority)} style={{ "--i": Math.min(index, 10) } as CSSProperties}>
      <Link href={`/isletme/${business.slug}`} className={styles.cardLink} aria-label={t("{name} mağazasını aç", { name: business.name })} />
      <div className={styles.cover}>
        {business.coverUrl
          ? showCover && <Image src={business.coverUrl} alt="" fill sizes={COVER_SIZES} fetchPriority={priority ? "high" : undefined} />
          : <span className={styles.coverFallback}>{business.name.charAt(0)}</span>}
        <div className={styles.badges}>
          <span className={styles.badge}>{categoryLabel}</span>
          {business.isVerified && <span className={cx(styles.badge, styles.badgeVerified)}><BadgeCheck size={12} /> {t("Doğrulanmış")}</span>}
        </div>
        <div className={styles.coverFoot}>
          {reviews > 0
            ? <span className={styles.rating}><Star size={13} /> {rating.toFixed(1)} <small>({reviews})</small></span>
            : <span className={styles.newTag}>{t("Yeni")}</span>}
        </div>
      </div>
      <div className={styles.body}>
        <span className={styles.logo}>{business.logoUrl ? (!deferImages && <Image src={business.logoUrl} alt="" fill sizes="52px" />) : business.name.charAt(0)}</span>
        <div style={{ minWidth: 0 }}>
          <h3 className={styles.name}>{business.name}</h3>
          {(location || distance) && <p className={styles.meta}><MapPin size={13} />{distance ? <b className={styles.distance} title={distance.approximate ? t("Yaklaşık (ilçe/il merkezine göre)") : undefined}>{distance.approximate ? "~" : ""}{distanceText(distance.km, intlLocale)}</b> : null} {location}</p>}
        </div>
      </div>
      {business.matchedServiceName && <div className={styles.tags}><span className={cx(styles.tag, styles.tagMatch)}><Sparkles size={11} /> {business.matchedServiceName}</span></div>}
      <div className={styles.actions}>
        <Link href={`/isletme/${business.slug}/randevu`} className={styles.book}>{t("Randevu al")} <ChevronRight size={16} /></Link>
        <button type="button" className={cx(styles.ghost, favorite && styles.heartOn)} onClick={onFavorite} aria-pressed={favorite} aria-label={favorite ? t("Favorilerden çıkar") : t("Favorilere ekle")}><Heart size={18} /></button>
        <button type="button" className={cx(styles.ghost, compared && styles.ghostOn)} onClick={onCompare} aria-pressed={compared} disabled={!compared && compareFull} aria-label={compared ? t("Karşılaştırmadan çıkar") : t("Karşılaştırmaya ekle")}>{compared ? <Check size={18} /> : <Scale size={18} />}</button>
      </div>
    </article>
  );
}

function FilterSheet({ cities, city, sort, verifiedOnly, resultCount, onApply, onClose }: {
  cities: string[];
  city: string;
  sort: SortKey;
  verifiedOnly: boolean;
  resultCount: number;
  onApply: (next: { city: string; sort: SortKey; verifiedOnly: boolean }) => void;
  onClose: () => void;
}) {
  const t = useT();
  const [draftCity, setDraftCity] = useState(city);
  const [draftSort, setDraftSort] = useState(sort);
  const [draftVerified, setDraftVerified] = useState(verifiedOnly);
  const [cityQuery, setCityQuery] = useState("");
  const filteredCities = cities.filter((item) => item.toLocaleLowerCase("tr").includes(cityQuery.toLocaleLowerCase("tr")));

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  return (
    <div className={styles.sheetBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={styles.sheet} role="dialog" aria-modal="true" aria-label={t("Filtreler")}>
        <div className={styles.grabber} aria-hidden="true" />
        <header className={styles.sheetHead}><h3>{t("Filtreler")}</h3><button type="button" className={styles.iconBtn} onClick={onClose} aria-label={t("Kapat")}><X size={18} /></button></header>
        <div className={styles.sheetBody}>
          <div className={styles.group}>
            <b>{t("SIRALAMA")}</b>
            <div className={styles.options}>{SORT_OPTIONS.filter((option) => option.value !== "distance" || sort === "distance").map((option) => <button key={option.value} type="button" className={cx(styles.option, draftSort === option.value && styles.optionOn)} onClick={() => setDraftSort(option.value)}>{draftSort === option.value ? <Check size={15} /> : <Sparkles size={15} />} {t(option.label)}</button>)}</div>
          </div>
          <div className={styles.group}>
            <b>{t("KONUM")}</b>
            {cities.length > 8 && <input className={styles.citySearch} placeholder={t("Şehir ara")} value={cityQuery} onChange={(event) => setCityQuery(event.target.value)} aria-label={t("Şehir ara")} />}
            <div className={styles.cityList}>
              <button type="button" className={cx(styles.option, !draftCity && styles.optionOn)} onClick={() => setDraftCity("")}><MapPin size={15} /> {t("Tüm şehirler")}</button>
              {filteredCities.map((item) => <button key={item} type="button" className={cx(styles.option, draftCity === item && styles.optionOn)} onClick={() => setDraftCity(item)}><MapPin size={15} /> {item}</button>)}
            </div>
          </div>
          <div className={styles.group}>
            <b>{t("GÜVEN")}</b>
            <button type="button" className={styles.toggleRow} onClick={() => setDraftVerified((value) => !value)} aria-pressed={draftVerified}>
              <span><strong>{t("Yalnızca doğrulanmış işletmeler")}</strong><small>{t("Belgeleri platform tarafından kontrol edilenler")}</small></span>
              <i className={cx(styles.switch, draftVerified && styles.switchOn)} aria-hidden="true" />
            </button>
          </div>
        </div>
        <footer className={styles.sheetFoot}>
          <button type="button" className={styles.pill} onClick={() => { setDraftCity(""); setDraftSort("recommended"); setDraftVerified(false); }}>{t("Sıfırla")}</button>
          <button type="button" className={cx(styles.pill, styles.pillPrimary)} onClick={() => onApply({ city: draftCity, sort: draftSort, verifiedOnly: draftVerified })}>{t("Göster")}{draftCity === city && draftSort === sort && draftVerified === verifiedOnly ? ` (${resultCount})` : ""}</button>
        </footer>
      </section>
    </div>
  );
}

function ComparisonModal({ businesses, onClose, onRemove }: { businesses: Business[]; onClose: () => void; onRemove: (id: string) => void }) {
  const t = useT();
  const rows = [
    { label: t("Müşteri puanı"), render: (business: Business) => business.reviewCount ? `${(business.rating ?? 0).toFixed(1)} / 5` : t("Henüz puan yok") },
    { label: t("Yorum"), render: (business: Business) => t("{count} değerlendirme", { count: business.reviewCount ?? 0 }) },
    { label: t("Konum"), render: (business: Business) => `${business.district}, ${business.city}` },
    { label: t("Kategori"), render: (business: Business) => canonicalBusinessCategory(business.category) },
    { label: t("Güven"), render: (business: Business) => business.isVerified ? t("Doğrulanmış işletme") : t("Standart profil") },
    { label: t("Randevu değişikliği"), render: (business: Business) => business.allowReschedule === false ? t("Kapalı") : t("Kullanılabilir") },
    { label: t("İptal", { ctx: "konu" }), render: (business: Business) => business.allowCancellation === false ? t("Kapalı") : t("Kullanılabilir") },
  ];
  const comparisonStyle = { "--comparison-count": Math.max(1, businesses.length) } as CSSProperties;

  return <div className="comparison-overlay" role="dialog" aria-modal="true" aria-label={t("İşletme karşılaştırması")} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="comparison-modal" style={comparisonStyle}><header><div><span><Scale size={15}/> {t("AKILLI KARŞILAŞTIRMA")}</span><h2>{t("Doğru işletmeyi yan yana seç.")}</h2><p>{t("Önemli bilgileri tek bakışta karşılaştır ve sana uygun yerden randevunu oluştur.")}</p></div><button type="button" onClick={onClose} aria-label={t("Karşılaştırmayı kapat")}><X/></button></header><div className="comparison-table"><div className="comparison-row comparison-head"><b>{t("Özellik")}</b>{businesses.map((business) => <article key={business.id}>{business.logoUrl ? <Image src={business.logoUrl} alt="" width={46} height={46}/> : <span>{business.name.charAt(0)}</span>}<div><strong>{business.name}</strong><small>{business.district}</small></div><button type="button" onClick={() => onRemove(business.id)} aria-label={t("{name} işletmesini çıkar", { name: business.name })}><X size={12}/></button></article>)}</div>{rows.map((row) => <div className="comparison-row" key={row.label}><b>{row.label}</b>{businesses.map((business) => <span key={business.id}>{row.render(business)}</span>)}</div>)}</div><footer>{businesses.map((business) => <Link key={business.id} href={`/isletme/${business.slug}/randevu`}>{t("{name} için randevu al", { name: business.name })} <ChevronRight size={14}/></Link>)}</footer><div className="comparison-mobile-cards">{businesses.map((business) => <article key={business.id}><header>{business.logoUrl ? <Image src={business.logoUrl} alt="" width={48} height={48}/> : <span>{business.name.charAt(0)}</span>}<div><strong>{business.name}</strong><small>{business.district}, {business.city}</small></div><button type="button" onClick={() => onRemove(business.id)} aria-label={t("{name} işletmesini çıkar", { name: business.name })}><X size={15}/></button></header><dl>{rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.render(business)}</dd></div>)}</dl><Link href={`/isletme/${business.slug}/randevu`}>{t("Randevu al")} <ChevronRight size={16}/></Link></article>)}</div></section></div>;
}

