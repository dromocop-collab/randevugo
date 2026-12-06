"use client";

import Link from "@/i18n/link";
import { usePathname } from "@/i18n/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftToLine, ChevronDown, Ellipsis, LogOut, Moon, PanelLeftClose, PanelLeftOpen, Search, ShieldCheck, Star, Sun } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils/cn";
import { AdminButton, Sheet } from "@/components/super-admin/ui";
import { ADMIN_MOBILE_PRIMARY, ADMIN_NAV_GROUPS, ADMIN_NAV_ITEMS, ALERTS_HREF, isNavActive, type AdminNavItem } from "./admin-nav";
import { actionableCount, badgeText, useGroupTotals, type NavBadge, type NavBadges } from "./admin-nav-badges";
import styles from "./admin-shell.module.css";

// Uyarılar sayfası bu olayı yayınlar; rozetler admin-nav-badges.ts'de.
export { PLATFORM_ALERTS_CHANGED_EVENT } from "./admin-nav-badges";

/** Menü öğesindeki rozet: renk aciliyete göre, canlı olanlar (analitik) nabız atan noktayla. */
function NavCount({ badge, compact }: { badge: NavBadge; compact?: boolean }) {
  return (
    <b key={badge.count} className={cn(compact ? styles.dockBadge : styles.count, styles[`tone_${badge.tone}`], badge.live && styles.countLive)} aria-label={badge.label} title={badge.label}>
      {badge.live ? <i aria-hidden /> : null}{badgeText(badge.count)}
    </b>
  );
}

const PIN_KEY = "superAdmin.sabitler";
const FOLD_KEY = "superAdmin.katliGruplar";
const PIN_GROUP = "Sabitlenenler";

/** localStorage'da tutulan küçük metin listesi (sabitlenen sayfalar, katlı gruplar). */
function useStoredList(key: string) {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
        if (Array.isArray(raw)) setList(raw.filter((x): x is string => typeof x === "string"));
      } catch { /* depolama kapalı */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [key]);
  const toggle = useCallback((value: string) => {
    setList((prev) => {
      const next = prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value];
      try { window.localStorage.setItem(key, JSON.stringify(next)); } catch { /* depolama kapalı */ }
      return next;
    });
  }, [key]);
  return [list, toggle] as const;
}

type Tip = { label: string; sub?: string; top: number; left: number };

export function AdminSidebar({
  collapsed, onToggleCollapsed, badges, onOpenSearch, onLogout,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  badges: NavBadges;
  onOpenSearch: () => void;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const groupTotals = useGroupTotals(badges);
  const [pinned, togglePin] = useStoredList(PIN_KEY);
  const [folded, toggleFold] = useStoredList(FOLD_KEY);
  const asideRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const [ind, setInd] = useState<{ y: number; h: number } | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const toplam = actionableCount(badges);

  // Sabitlenenler en üstte kendi grubunda; kendi gruplarında tekrar görünmez.
  const groups = useMemo(() => {
    const pinItems = pinned.map((href) => ADMIN_NAV_ITEMS.find((x) => x.href === href)).filter((x): x is AdminNavItem => !!x);
    const rest = ADMIN_NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((x) => !pinned.includes(x.href)) })).filter((g) => g.items.length);
    return pinItems.length ? [{ label: PIN_GROUP, items: pinItems }, ...rest] : rest;
  }, [pinned]);
  // Grup rozet toplamları sabitlenenler grubunu da kapsasın.
  const totals = useMemo<Record<string, number>>(() => ({ ...groupTotals, [PIN_GROUP]: actionableCount(badges, pinned) }), [badges, groupTotals, pinned]);

  // Kayan aktif gösterge: etkin bağlantının yerini ölçer (katlama/açma, daraltma ve sabitleme sonrası da).
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const el = nav.querySelector<HTMLElement>('a[aria-current="page"]');
      if (!el || el.offsetHeight === 0) { setInd(null); return; }
      const top = el.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
      setInd({ y: top, h: el.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    nav.querySelectorAll("[data-grup-govde]").forEach((g) => ro.observe(g));
    ro.observe(nav);
    return () => ro.disconnect();
  }, [pathname, collapsed, folded, pinned]);

  // Sayfa değişince etkin bağlantı görünür alana kaydırılır.
  useEffect(() => {
    navRef.current?.querySelector<HTMLElement>('a[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  const onMove = (e: RPointerEvent<HTMLElement>) => {
    const el = asideRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  const showTip = (e: SyntheticEvent<HTMLElement>, label: string, sub?: string) => {
    if (!collapsed) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ label, sub, top: r.top + r.height / 2, left: r.right + 14 });
  };
  const hideTip = () => setTip(null);

  const email = user?.email ?? null;
  const name = user?.displayName || email?.split("@")[0] || "Yönetici";
  let index = 0;

  return (
    <aside ref={asideRef} className={styles.sidebar} aria-label="Süper admin menüsü" onPointerMove={onMove} onPointerLeave={hideTip}>
      <span className={styles.aurora} aria-hidden><i /><i /><i /></span>
      <Link href="/super-admin" className={styles.brand} title="Platform Özeti">
        <span className={styles.brandMark}><ShieldCheck size={20} strokeWidth={2.2} /></span>
        <span className={styles.brandText}><small>SÜPER ADMİN <i className={styles.brandLive} aria-hidden /></small><b>SeninRandevun</b></span>
      </Link>
      <button type="button" className={styles.sideSearch} onClick={onOpenSearch} title="Ara veya git (⌘K)"
        onPointerEnter={(e) => showTip(e, "Ara veya git", "⌘K")} onPointerLeave={hideTip}>
        <Search size={15} aria-hidden /><span>Ara veya git…</span><kbd className={styles.kbd}>⌘K</kbd>
      </button>
      <nav ref={navRef} className={styles.navScroll} aria-label="Bölümler" onScroll={hideTip}>
        <span className={styles.navIndicator} aria-hidden
          style={ind ? { transform: `translateY(${ind.y}px)`, height: ind.h, opacity: 1 } : { opacity: 0 }} />
        {groups.map((group) => {
          const isPin = group.label === PIN_GROUP;
          const kapali = !collapsed && folded.includes(group.label);
          const icindeAktif = group.items.some((x) => isNavActive(x.href, pathname));
          const total = totals[group.label] ?? 0;
          return (
            <div key={group.label} className={cn(styles.group, isPin && styles.groupPin)}>
              <button type="button" className={styles.groupLabel} onClick={() => toggleFold(group.label)} aria-expanded={!kapali} disabled={collapsed}>
                {isPin ? <Star size={10} aria-hidden className={styles.groupStar} /> : null}
                <span>{group.label}</span>
                {kapali && icindeAktif ? <i className={styles.groupHere} aria-label="Bu bölümdesin" /> : null}
                {total ? <em className={styles.groupTotal} title={`${total} bekleyen iş`}>{badgeText(total)}</em> : null}
                <ChevronDown size={12} aria-hidden className={styles.groupChev} />
              </button>
              <div className={cn(styles.groupBody, kapali && styles.groupBodyKapali)} data-grup-govde>
                <div>
                  {group.items.map((item) => {
                    const active = isNavActive(item.href, pathname);
                    const Icon = item.icon;
                    const badge = badges[item.href];
                    const isPinned = pinned.includes(item.href);
                    const i = index++;
                    return (
                      <div key={item.href} className={styles.navRow} style={{ "--i": i } as CSSProperties}>
                        <Link href={item.href} aria-current={active ? "page" : undefined} tabIndex={kapali ? -1 : undefined}
                          title={collapsed ? undefined : badge?.label}
                          aria-label={collapsed ? (badge ? `${item.label} · ${badge.label}` : item.label) : undefined}
                          onPointerEnter={(e) => showTip(e, item.label, badge?.label)} onPointerLeave={hideTip}
                          onFocus={(e) => showTip(e, item.label, badge?.label)} onBlur={hideTip}
                          className={cn(styles.navLink, active && styles.navActive, badge && !badge.live && styles.navPending, badge && styles[`tone_${badge.tone}`])}>
                          <span className={styles.navIcon}><Icon size={18} strokeWidth={1.9} aria-hidden /></span>
                          <span className={styles.navLabel}>{item.label}</span>
                          {badge ? <NavCount badge={badge} /> : null}
                        </Link>
                        {!collapsed && (
                          <button type="button" className={cn(styles.pinBtn, isPinned && styles.pinOn)} tabIndex={kapali ? -1 : undefined}
                            onClick={() => togglePin(item.href)} aria-pressed={isPinned}
                            aria-label={isPinned ? `${item.label} sabitlemesini kaldır` : `${item.label} sayfasını üste sabitle`}
                            title={isPinned ? "Sabitlemeyi kaldır" : "Üste sabitle"}>
                            <Star size={13} aria-hidden />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className={styles.sideFoot}>
        <Link href={toplam ? (badges[ALERTS_HREF] ? ALERTS_HREF : firstPendingHref(badges)) : "/super-admin"} className={cn(styles.pulseCard, toplam > 0 && styles.pulseBusy)}
          onPointerEnter={(e) => showTip(e, toplam ? `${toplam} iş bekliyor` : "Her şey yolunda", "Bekleyen işler")} onPointerLeave={hideTip}>
          <span className={styles.pulseOrb} aria-hidden><i /></span>
          <span className={styles.pulseText}>
            <b>{toplam ? `${badgeText(toplam)} iş bekliyor` : "Her şey yolunda"}</b>
            <small>{toplam ? "Rozetli bölümlere göz at" : "Bekleyen iş yok"}</small>
          </span>
        </Link>
        <div className={styles.profile}>
          <span className={styles.profileAvatar} aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element -- Google/Apple profil fotoğrafı, harici alan */}
            {user?.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : name.slice(0, 1).toLocaleUpperCase("tr-TR")}
            <i />
          </span>
          <span className={styles.profileText}><b>{name}</b>{email ? <small>{email}</small> : null}</span>
        </div>
        <div className={styles.footRow}>
          <Link href="/dashboard" className={styles.footBtn} aria-label="İşletme paneline dön" title={collapsed ? undefined : "İşletme paneline dön"}
            onPointerEnter={(e) => showTip(e, "İşletme paneline dön")} onPointerLeave={hideTip}>
            <ArrowLeftToLine size={16} aria-hidden /><span className={styles.footLabel}>İşletme</span>
          </Link>
          <button type="button" className={styles.footBtn} onClick={onLogout} aria-label="Çıkış yap"
            onPointerEnter={(e) => showTip(e, "Çıkış yap")} onPointerLeave={hideTip}>
            <LogOut size={16} aria-hidden /><span className={styles.footLabel}>Çıkış</span>
          </button>
          <button type="button" className={styles.footBtn} onClick={() => { hideTip(); onToggleCollapsed(); }} aria-pressed={collapsed}
            aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"} title={collapsed ? undefined : "Menüyü daralt (⌘B)"}
            onPointerEnter={(e) => showTip(e, "Menüyü genişlet", "⌘B")} onPointerLeave={hideTip}>
            {collapsed ? <PanelLeftOpen size={16} aria-hidden /> : <PanelLeftClose size={16} aria-hidden />}
            <span className={styles.footLabel}>Daralt</span>
          </button>
        </div>
      </div>
      {tip && typeof document !== "undefined" && createPortal(
        <div className={styles.tip} style={{ top: tip.top, left: tip.left }} role="tooltip">
          <b>{tip.label}</b>{tip.sub ? <small>{tip.sub}</small> : null}
        </div>,
        document.body,
      )}
    </aside>
  );
}

/** Bekleyen işi olan ilk sayfa (menü sırasıyla; canlı rozetler hariç). */
function firstPendingHref(badges: NavBadges) {
  return ADMIN_NAV_ITEMS.find((item) => badges[item.href] && !badges[item.href]!.live)?.href ?? "/super-admin";
}

export function AdminMobileNav({
  badges, email, theme, onToggleTheme, onLogout, onOpenSearch,
}: {
  badges: NavBadges;
  email?: string | null;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onLogout: () => void;
  onOpenSearch: () => void;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const primary = ADMIN_MOBILE_PRIMARY.map((href) => ADMIN_NAV_ITEMS.find((item) => item.href === href)!).filter(Boolean);
  const moreActive = !primary.some((item) => isNavActive(item.href, pathname));
  // "Daha fazla" içindeki sayfaların bekleyen işi: düğmede toplam rozet.
  const hiddenPending = actionableCount(badges, ADMIN_NAV_ITEMS.filter((item) => !ADMIN_MOBILE_PRIMARY.includes(item.href)).map((item) => item.href));
  // Sayfa değişince sheet kapanır (render sırasında senkron; efekt gerekmez).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setMoreOpen(false); }

  return (
    <>
      <nav className={styles.dock} aria-label="Hızlı gezinme">
        {primary.map((item) => {
          const active = isNavActive(item.href, pathname);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn(styles.dockItem, active && styles.dockActive)}>
              <span className={styles.dockIcon}>
                <Icon size={19} strokeWidth={2} aria-hidden />
                {badges[item.href] ? <NavCount badge={badges[item.href]!} compact /> : null}
              </span>
              <span className={styles.dockLabel}>{item.short ?? item.label}</span>
            </Link>
          );
        })}
        <button type="button" className={cn(styles.dockItem, (moreActive || moreOpen) && styles.dockActive)} onClick={() => setMoreOpen(true)} aria-haspopup="dialog" aria-expanded={moreOpen}>
          <span className={styles.dockIcon}>
            <Ellipsis size={20} aria-hidden />
            {hiddenPending > 0 ? <b className={cn(styles.dockBadge, styles.tone_amber)} aria-label={`Diğer bölümlerde ${hiddenPending} bekleyen iş`}>{badgeText(hiddenPending)}</b> : null}
          </span>
          <span className={styles.dockLabel}>Daha fazla</span>
        </button>
      </nav>
      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Tüm bölümler" description="Platform yönetiminin tamamına buradan ulaşın.">
        <AdminButton variant="secondary" icon={Search} className="mb-4 w-full !justify-start" onClick={() => { setMoreOpen(false); onOpenSearch(); }}>Sayfa veya işletme ara</AdminButton>
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.label} className={styles.moreGroup}>
            <span className={styles.moreLabel}>{group.label}</span>
            <div className={styles.moreGrid}>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href, pathname);
                return (
                  <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn(styles.moreTile, active && styles.moreTileActive, badges[item.href] && !badges[item.href]!.live && styles.moreTilePending)}>
                    <Icon size={19} aria-hidden />
                    <span>{item.label}</span>
                    {badges[item.href] ? <NavCount badge={badges[item.href]!} compact /> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
        <div className={styles.moreAccount}>
          {email && <span className={styles.moreEmail}>{email}</span>}
          <div className={styles.moreActions}>
            <AdminButton size="sm" variant="secondary" icon={theme === "light" ? Moon : Sun} onClick={onToggleTheme}>{theme === "light" ? "Koyu" : "Açık"}</AdminButton>
            <AdminButton size="sm" variant="secondary" icon={ArrowLeftToLine} href="/dashboard">İşletme</AdminButton>
            <AdminButton size="sm" variant="ghost" icon={LogOut} onClick={onLogout}>Çıkış</AdminButton>
          </div>
        </div>
      </Sheet>
    </>
  );
}
