"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import {
  AtSign, Building2, CalendarCog, CheckCircle2, Clock3, Gauge, Globe2, Images, LoaderCircle, MapPin, MessageSquareText,
  Palette, Search, Send, Share2, ShieldAlert, ShieldCheck, Sparkles, Store, Trash2, type LucideIcon,
} from "lucide-react";
import { ImageUploader } from "@/components/ui/image-uploader";
import { useBusiness } from "@/hooks/use-business";
import { LiveQueueSettings } from "@/features/live-queue/live-queue-settings";
import { BusinessAvailabilitySettings } from "@/features/availability/business-availability-settings";
import { PushToggleCard } from "@/features/push";
import { setCompanionHidden, useCompanionHidden } from "@/features/business-companion/companion-settings";
import { BusinessBookingFieldsEditor } from "@/features/booking-fields/business-booking-fields-editor";
import { getBusinessById, updateBusiness } from "@/features/businesses/business-repository";
import { submitBusinessProfileChange } from "@/features/businesses/business-profile-review-repository";
import { uploadBusinessImage } from "@/lib/firebase/upload";
import { createCategoryRequest, listDynamicCategories } from "@/features/categories/category-request-repository";
import type { Business, BusinessCategory, BusinessType, SmsPreferences, SocialMediaLinks } from "@/types/business";
import { canonicalBusinessCategory } from "@/lib/business-categories";
import { ConfirmSheet, HeroChip, Notice, Panel, SaveBar, Sk, StudioHero, StudioPage, ToggleRow, cx, studio as k } from "../_studio";
import { AppearanceSection } from "./appearance-section";
import { NotificationSoundSection } from "./notification-sound-section";
import { InstagramGlyph } from "@/features/share/instagram-glyph";
import { InstagramShareSheet } from "@/features/share/instagram-share-sheet";
import st from "./settings.module.css";
import { CitySelect, DistrictSelect } from "@/components/ui/place-combobox";
import { BusinessLocationPicker } from "@/features/businesses/business-location-picker";
import { useIntlLocale, useLocale, useT } from "@/i18n/client";
import { localizeHref, tk } from "@/i18n/config";

const DEFAULT_CATEGORY_OPTIONS: { value: string; label: string }[] = [
  { value: "kuafor", label: tk("Kuaför") },
  { value: "berber", label: tk("Berber") },
  { value: "guzellik", label: tk("Güzellik Merkezi") },
  { value: "nail", label: "Nail Studio" },
  { value: "spor", label: tk("Spor / Personal Training") },
  { value: "danismanlik", label: tk("Danışmanlık") },
  { value: "veteriner", label: tk("Veteriner") },
  { value: "servis", label: tk("Servis / Teknik") },
  { value: "saglik", label: tk("Sağlık") },
  { value: "egitim", label: tk("Eğitim") },
  { value: "yazilim", label: tk("Yazılım / Web / Video") },
  { value: "diger", label: tk("Diğer") },
];

const BIZ_TYPE_OPTIONS = [
  { value: "", label: tk("Belirtilmemiş") },
  { value: "kadin", label: tk("Kadın") },
  { value: "erkek", label: tk("Erkek") },
  { value: "unisex", label: "Unisex" },
];


const SOCIAL_FIELDS = [
  { key: "instagram", label: "Instagram", placeholder: tk("instagram.com/isletmeniz") },
  { key: "facebook", label: "Facebook", placeholder: tk("facebook.com/isletmeniz") },
  { key: "twitter", label: "Twitter / X", placeholder: tk("x.com/isletmeniz") },
  { key: "tiktok", label: "TikTok", placeholder: tk("tiktok.com/@isletmeniz") },
  { key: "youtube", label: "YouTube", placeholder: tk("youtube.com/@isletmeniz") },
  { key: "whatsapp", label: "WhatsApp", placeholder: "05XX XXX XX XX" },
] as const;

const SMS_FIELDS = [
  ["confirmation", tk("Randevu onayı"), tk("Randevu oluştuğunda bilgi verir")],
  ["reminder", tk("1 saat önce hatırlatma"), tk("Randevu öncesinde otomatik gönderilir")],
  ["cancellation", tk("İptal bildirimi"), tk("İptal edilen randevuyu müşteriye bildirir")],
  ["reschedule", tk("Saat değişikliği"), tk("Yeni tarih ve saati müşteriye iletir")],
] as const;

type Tab = "bilgiler" | "gorseller" | "sosyal" | "randevu" | "gorunum";

type InfoForm = { name: string; category: BusinessCategory; businessType: BusinessType | ""; description: string; phone: string; email: string; address: string; city: string; district: string; website: string };
type RulesForm = { minNotice: number; maxDaysAhead: number; bufferBefore: number; bufferAfter: number; slotInterval: number; allowCancel: boolean; allowReschedule: boolean; allowOnlineBooking: boolean; allowMultiService: boolean; allowGroup: boolean; cancelDeadline: number; smsPreferences: SmsPreferences };

const EMPTY_INFO: InfoForm = { name: "", category: "diger", businessType: "", description: "", phone: "", email: "", address: "", city: "", district: "", website: "" };
const DEFAULT_RULES: RulesForm = { minNotice: 60, maxDaysAhead: 45, bufferBefore: 0, bufferAfter: 10, slotInterval: 15, allowCancel: true, allowReschedule: true, allowOnlineBooking: true, allowMultiService: true, allowGroup: true, cancelDeadline: 60, smsPreferences: { confirmation: true, reminder: true, cancellation: true, reschedule: true } };

const TABS: { id: Tab; label: string; short: string; note: string; icon: LucideIcon }[] = [
  { id: "bilgiler", label: tk("İşletme Bilgileri"), short: tk("Profil"), note: tk("Profil, iletişim ve konum"), icon: Building2 },
  { id: "gorseller", label: tk("Marka Stüdyosu"), short: tk("Görseller"), note: tk("Logo, kapak ve galeri"), icon: Images },
  { id: "sosyal", label: tk("Dijital Kanallar"), short: tk("Kanallar"), note: tk("Sosyal medya ve WhatsApp"), icon: Share2 },
  { id: "randevu", label: tk("Randevu Motoru"), short: tk("Randevu"), note: tk("Takvim, süre, iptal, SMS ve bildirim"), icon: CalendarCog },
  { id: "gorunum", label: tk("Görünüm"), short: tk("Görünüm"), note: tk("Panel renk atmosferi"), icon: Palette },
];

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function cleanSocial(value: SocialMediaLinks) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === "string" && v.trim() !== "")) as SocialMediaLinks;
}

export default function SettingsPage() {
  const t = useT();
  const locale = useLocale();
  const intl = useIntlLocale();
  const { businessId } = useBusiness();
  const [business, setBusiness] = useState<Business | null>(null);
  // Onaya gönderilmiş ama henüz yayında olmayan galeri. Art arda eklemede/silmede bir öncekinin
  // kaybolmaması için taban bu olur (sunucu bekleyen isteği alan alan birleştirir; galeriyi bütün olarak değiştirir).
  const [pendingGallery, setPendingGallery] = useState<string[] | null>(null);
  const galleryBase = pendingGallery ?? business?.galleryUrls ?? [];
  const [instagramOpen, setInstagramOpen] = useState(false);
  const closeInstagram = useCallback(() => setInstagramOpen(false), []);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("bilgiler");
  // Derin bağlantı: /dashboard/ayarlar?tab=randevu (ör. sitedeki işletme yardımcısından).
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested && TABS.some((tab) => tab.id === requested)) queueMicrotask(() => setActiveTab(requested as Tab));
  }, []);
  const [settingsSearch, setSettingsSearch] = useState("");
  const [categoryOptions, setCategoryOptions] = useState(DEFAULT_CATEGORY_OPTIONS);

  // Profil formu + kayıtlı (yayındaki / onaya gönderilen) taban
  const [info, setInfo] = useState<InfoForm>(EMPTY_INFO);
  const [infoBase, setInfoBase] = useState<InfoForm>(EMPTY_INFO);
  const [customCategory, setCustomCategory] = useState("");
  const [requestingCategory, setRequestingCategory] = useState(false);
  const [categoryRequested, setCategoryRequested] = useState(false);

  // Dijital kanallar
  const [social, setSocial] = useState<SocialMediaLinks>({});
  const [socialBase, setSocialBase] = useState<SocialMediaLinks>({});

  // Randevu kuralları
  const [rules, setRules] = useState<RulesForm>(DEFAULT_RULES);
  const [rulesBase, setRulesBase] = useState<RulesForm>(DEFAULT_RULES);

  const [galleryToRemove, setGalleryToRemove] = useState<string | null>(null);
  const [removingGallery, setRemovingGallery] = useState(false);

  const setInfoField = <K extends keyof InfoForm>(key: K, value: InfoForm[K]) => setInfo((current) => ({ ...current, [key]: value }));
  const setRule = <K extends keyof RulesForm>(key: K, value: RulesForm[K]) => setRules((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;

    getBusinessById(businessId).then((biz) => {
      if (cancelled || !biz) return;
      setBusiness(biz);
      const nextInfo: InfoForm = {
        name: biz.name,
        category: canonicalBusinessCategory(biz.category),
        businessType: biz.businessType ?? "",
        description: biz.description ?? "",
        phone: biz.phone,
        email: biz.email,
        address: biz.address,
        city: biz.city,
        district: biz.district,
        website: biz.website ?? "",
      };
      setInfo(nextInfo);
      setInfoBase(nextInfo);
      setSocial(biz.socialMedia ?? {});
      setSocialBase(biz.socialMedia ?? {});
      const nextRules: RulesForm = {
        minNotice: biz.minimumBookingNoticeMinutes,
        maxDaysAhead: biz.maximumBookingDaysAhead,
        bufferBefore: biz.bufferBeforeMinutes ?? 0,
        bufferAfter: biz.bufferAfterMinutes ?? biz.appointmentBufferMinutes ?? 10,
        slotInterval: biz.slotIntervalMinutes ?? 15,
        allowCancel: biz.allowCancellation ?? true,
        allowReschedule: biz.allowReschedule ?? true,
        allowOnlineBooking: biz.allowOnlineBooking !== false,
        allowMultiService: biz.allowMultiServiceBooking !== false,
        allowGroup: biz.allowGroupBooking !== false,
        cancelDeadline: biz.cancellationDeadlineMinutes ?? 60,
        smsPreferences: {
          confirmation: biz.smsPreferences?.confirmation !== false,
          reminder: biz.smsPreferences?.reminder !== false,
          cancellation: biz.smsPreferences?.cancellation !== false,
          reschedule: biz.smsPreferences?.reschedule !== false,
          whatsappFirst: biz.smsPreferences?.whatsappFirst !== false,
          followUp: biz.smsPreferences?.followUp !== false,
        },
      };
      setRules(nextRules);
      setRulesBase(nextRules);
      setLoading(false);
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [businessId]);

  // Firestore'daki dinamik kategoriler
  useEffect(() => {
    listDynamicCategories().then((dynamic) => {
      const existing = new Set(DEFAULT_CATEGORY_OPTIONS.map((o) => o.value));
      const merged = [...DEFAULT_CATEGORY_OPTIONS.filter((o) => o.value !== "diger")];
      dynamic.forEach((dc) => {
        const canonicalSlug = canonicalBusinessCategory(dc.slug);
        if (!existing.has(canonicalSlug)) {
          existing.add(canonicalSlug);
          merged.push({ value: canonicalSlug, label: dc.label });
        }
      });
      // "Diğer" her zaman sonda
      merged.push({ value: "diger", label: tk("Diğer") });
      setCategoryOptions(merged);
    }).catch(() => {});
  }, []);

  const infoDirty = !same(info, infoBase);
  const socialDirty = !same(cleanSocial(social), cleanSocial(socialBase));
  const rulesDirty = !same(rules, rulesBase);
  const dirtyByTab: Partial<Record<Tab, boolean>> = { bilgiler: infoDirty, sosyal: socialDirty, randevu: rulesDirty };

  async function handleSaveInfo(e: FormEvent) {
    e.preventDefault();
    if (!businessId) return;

    if (!info.name.trim()) { toast.error(t("İşletme adı zorunludur.")); return; }
    if (!info.phone.trim()) { toast.error(t("Telefon zorunludur.")); return; }
    if (!info.email.trim()) { toast.error(t("E-posta zorunludur.")); return; }
    if (!info.address.trim()) { toast.error(t("Adres zorunludur.")); return; }
    if (!info.city.trim()) { toast.error(t("Şehir zorunludur.")); return; }
    if (!info.district.trim()) { toast.error(t("İlçe zorunludur.")); return; }

    setSaving(true);
    try {
      const updateData: Record<string, unknown> = {
        name: info.name.trim(),
        category: info.category,
        businessType: info.businessType || null,
        phone: info.phone.trim(),
        email: info.email.trim(),
        address: info.address.trim(),
        city: info.city.trim(),
        district: info.district.trim(),
        description: info.description.trim(),
        website: info.website.trim(),
      };

      const result = await submitBusinessProfileChange(businessId, updateData);
      setBusiness((prev) => prev ? { ...prev, ...(result.applied ? updateData : {}), profileReviewStatus: result.applied ? "approved" : "pending" } : prev);
      setInfoBase(info);
      toast.success(result.applied ? t("Değişiklikler kaydedildi ve mağazanızda yayında.") : t("Değişiklikler süper admin onayına gönderildi. Mevcut profiliniz onaya kadar yayında kalır."));
    } catch (err) {
      console.error("updateBusiness error:", err);
      const msg = (err as Error)?.message ?? "";
      if (msg.includes("permission-denied")) {
        toast.error(t("Yetki hatası: Bu işletmeyi güncelleme yetkiniz yok."));
      } else {
        toast.error(t("Güncelleme başarısız: {message}", { message: t(msg) }));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSocial(e: FormEvent) {
    e.preventDefault();
    if (!businessId) return;
    setSaving(true);
    try {
      const result = await submitBusinessProfileChange(businessId, { socialMedia: social });
      setBusiness((prev) => prev ? { ...prev, ...(result.applied ? { socialMedia: social } : {}), profileReviewStatus: result.applied ? "approved" : "pending" } : prev);
      setSocialBase(social);
      toast.success(result.applied ? t("Dijital kanallar kaydedildi ve mağazanızda yayında.") : t("Dijital kanallar süper admin onayına gönderildi."));
    } catch {
      toast.error(t("Güncelleme başarısız."));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAppointment(e: FormEvent) {
    e.preventDefault();
    if (!businessId) return;
    const { minNotice, maxDaysAhead, bufferBefore, bufferAfter, cancelDeadline } = rules;
    if (minNotice < 0 || minNotice > 10080) { toast.error(t("Minimum bildirim süresi 0 ile 10.080 dakika arasında olmalıdır.")); return; }
    if (maxDaysAhead < 1 || maxDaysAhead > 365) { toast.error(t("Randevu penceresi 1 ile 365 gün arasında olmalıdır.")); return; }
    if (bufferBefore < 0 || bufferBefore > 180 || bufferAfter < 0 || bufferAfter > 180) { toast.error(t("Hazırlık süreleri en fazla 180 dakika olabilir.")); return; }
    if (cancelDeadline < 0 || cancelDeadline > 10080) { toast.error(t("İptal süresi 0 ile 10.080 dakika arasında olmalıdır.")); return; }
    setSaving(true);
    try {
      await updateBusiness(businessId, {
        minimumBookingNoticeMinutes: minNotice,
        maximumBookingDaysAhead: maxDaysAhead,
        appointmentBufferMinutes: bufferAfter,
        bufferBeforeMinutes: bufferBefore,
        bufferAfterMinutes: bufferAfter,
        slotIntervalMinutes: rules.slotInterval,
        allowCancellation: rules.allowCancel,
        allowReschedule: rules.allowReschedule,
        allowOnlineBooking: rules.allowOnlineBooking,
        allowMultiServiceBooking: rules.allowMultiService,
        allowGroupBooking: rules.allowGroup,
        cancellationDeadlineMinutes: cancelDeadline,
        smsPreferences: rules.smsPreferences,
      });
      setRulesBase(rules);
      toast.success(t("Randevu ayarları güncellendi."));
    } catch {
      toast.error(t("Güncelleme başarısız."));
    } finally {
      setSaving(false);
    }
  }

  async function requestCategory() {
    if (!businessId || !customCategory.trim()) return;
    setRequestingCategory(true);
    try {
      await createCategoryRequest(businessId, info.name, customCategory.trim());
      setCategoryRequested(true);
      toast.success(t("Kategori isteğiniz Super Admin onayına gönderildi."));
    } catch {
      toast.error(t("Kategori isteği gönderilemedi."));
    } finally {
      setRequestingCategory(false);
    }
  }

  async function removeGalleryImage() {
    if (!businessId || !galleryToRemove) return;
    const updated = galleryBase.filter((item) => item !== galleryToRemove);
    setRemovingGallery(true);
    try {
      await submitBusinessProfileChange(businessId, { galleryUrls: updated });
      setPendingGallery(updated);
      setBusiness((prev) => prev ? { ...prev, profileReviewStatus: "pending" } : prev);
      toast.success(t("Galeri değişikliği onaya gönderildi."));
      setGalleryToRemove(null);
    } catch {
      toast.error(t("Değişiklik gönderilemedi."));
    } finally {
      setRemovingGallery(false);
    }
  }

  function applyBookingPreset(preset: "balanced" | "flexible" | "protected") {
    if (preset === "flexible") setRules((r) => ({ ...r, minNotice: 30, maxDaysAhead: 60, bufferBefore: 0, bufferAfter: 5, slotInterval: 15 }));
    if (preset === "balanced") setRules((r) => ({ ...r, minNotice: 60, maxDaysAhead: 45, bufferBefore: 5, bufferAfter: 10, slotInterval: 15 }));
    if (preset === "protected") setRules((r) => ({ ...r, minNotice: 180, maxDaysAhead: 30, bufferBefore: 10, bufferAfter: 15, slotInterval: 15 }));
    toast.success(t("Randevu profili uygulandı. Kaydederek etkinleştirebilirsiniz."));
  }

  const filteredTabs = useMemo(() => {
    const term = settingsSearch.trim().toLocaleLowerCase(intl);
    return term ? TABS.filter((tab) => `${t(tab.label)} ${t(tab.note)}`.toLocaleLowerCase(intl).includes(term)) : TABS;
  }, [settingsSearch, t, intl]);

  if (loading) {
    return (
      <StudioPage label={t("Ayarlar yükleniyor")}>
        <div role="status" aria-live="polite" className={st.skeleton}>
          <Sk h={170} r={26} />
          <div className={st.layout}>
            <div className={st.skeletonNav}>{TABS.map((tab) => <Sk key={tab.id} h={56} r={16} />)}</div>
            <div className={k.panel} style={{ display: "grid", gap: 14 }}>
              <Sk h={22} w="45%" />
              {Array.from({ length: 5 }, (_, i) => <Sk key={i} h={50} r={14} />)}
            </div>
          </div>
          <span className={k.srOnly}>{t("Ayarlar yükleniyor")}</span>
        </div>
      </StudioPage>
    );
  }

  const profileSignals = [info.name, info.category !== "diger" ? info.category : "", info.phone, info.email, info.address, info.city, info.district, info.description, business?.logoUrl, business?.coverUrl];
  const profileScore = Math.round(profileSignals.filter(Boolean).length / profileSignals.length * 100);
  const socialCount = Object.values(social).filter((value) => value?.trim()).length;
  const assetCount = (business?.galleryUrls?.length ?? 0) + Number(Boolean(business?.logoUrl)) + Number(Boolean(business?.coverUrl));
  const activeMeta = TABS.find((tab) => tab.id === activeTab) ?? TABS[0];

  const saveBar = activeTab === "bilgiler"
    ? <SaveBar visible={infoDirty} saving={saving} form="settings-info-form" saveLabel={t("Onaya gönder")} note={t("Onaya kadar mevcut profil yayında")} onReset={() => { setInfo(infoBase); setCategoryRequested(false); }} />
    : activeTab === "sosyal"
      ? <SaveBar visible={socialDirty} saving={saving} form="settings-social-form" saveLabel={t("Onaya gönder")} note={t("Kontrol sonrası yayınlanır")} onReset={() => setSocial(socialBase)} />
      : activeTab === "randevu"
        ? <SaveBar visible={rulesDirty} saving={saving} form="settings-rules-form" saveLabel={t("Kaydet")} note={t("Uygunluk motoruna anında yansır")} onReset={() => setRules(rulesBase)} />
        : null;

  return (
    <StudioPage className={st.page}>
      <StudioHero
        eyebrow={t("İşletme kontrol merkezi")}
        icon={Sparkles}
        title={t("Ayarlar")}
        description={t("Profil, marka, kanallar ve randevu kurallarını tek yerden, güvenle yönet.")}
        actions={business?.slug
          ? <>
              <a className={cx(k.btn, k.btnGlass)} href={localizeHref(`/isletme/${business.slug}`, locale)} target="_blank" rel="noreferrer"><Globe2 size={16} aria-hidden /> {t("Profili önizle")}</a>
              {business.status === "active" && business.isPublished
                ? <button type="button" className={cx(k.btn, k.btnGlass)} onClick={() => setInstagramOpen(true)} aria-haspopup="dialog"><InstagramGlyph size={16} /> {t("Instagram için görsel")}</button>
                : null}
            </>
          : null}
      >
        <HeroChip icon={ShieldCheck} value={t("%{percent}", { percent: profileScore })} label={t("profil")} />
        <HeroChip icon={AtSign} value={`${socialCount}/6`} label={t("kanal")} />
        <HeroChip icon={Clock3} value={t("{minutes} dk", { minutes: rules.slotInterval })} label={t("slot")} />
      </StudioHero>
      {business?.slug ? <InstagramShareSheet open={instagramOpen} onClose={closeInstagram} slug={business.slug} businessName={business.name} version={business.updatedAt} /> : null}

      {business?.profileReviewStatus === "pending" && (
        <Notice tone="warn" icon={ShieldCheck} title={t("Yayın öncesi inceleme sürüyor")}>
          {t("Gönderdiğiniz profil değişiklikleri güvenlik ve içerik kontrolünden sonra yayına alınacak. Bu sırada mevcut profiliniz kesintisiz görünür.")}
        </Notice>
      )}
      {business?.profileReviewStatus === "rejected" && (
        <Notice tone="bad" icon={ShieldAlert} title={t("Son profil değişikliği onaylanmadı")}>
          {business.profileReviewNote || t("Bilgileri gözden geçirip yeniden gönderebilirsiniz.")}
        </Notice>
      )}

      <div className={st.layout}>
        <nav className={st.nav} aria-label={t("Ayar bölümleri")}>
          <label className={st.navSearch}>
            <Search size={16} aria-hidden />
            <span className={k.srOnly}>{t("Ayarlarda ara")}</span>
            <input type="search" value={settingsSearch} onChange={(event) => setSettingsSearch(event.target.value)} placeholder={t("Ayarlarda ara…")} />
          </label>
          <div className={st.navList} role="tablist" aria-orientation="vertical">
            {filteredTabs.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button key={tab.id} type="button" role="tab" aria-selected={selected} aria-controls="settings-panel" className={st.navItem} onClick={() => setActiveTab(tab.id)}>
                  <i aria-hidden><Icon size={17} strokeWidth={1.9} /></i>
                  <span><b><em className={st.long}>{t(tab.label)}</em><em className={st.short}>{t(tab.short)}</em></b><small>{t(tab.note)}</small></span>
                  {dirtyByTab[tab.id] ? <span className={st.dirtyDot} aria-label={t("Kaydedilmemiş değişiklik")} /> : null}
                </button>
              );
            })}
            {!filteredTabs.length && <p className={st.navEmpty}>{t("Bu ifadeyle eşleşen ayar bulunamadı.")}</p>}
          </div>
        </nav>

        <div id="settings-panel" role="tabpanel" aria-label={t(activeMeta.label)} className={st.content} key={activeTab}>
          {activeTab === "bilgiler" && (
            <>
              <div className={st.storeCard}>
                <span className={st.storeLogo}>{business?.logoUrl ? <Image src={business.logoUrl} alt="" width={56} height={56} /> : <Store size={24} aria-hidden />}</span>
                <span className={st.storeText}><small>{t("Canlı mağaza kartı")}</small><b>{info.name || t("İşletme adınız")}</b><em><MapPin size={13} aria-hidden /> {info.district || t("İlçe")}, {info.city || t("Şehir")}</em></span>
                <span className={st.scoreRing} style={{ ["--score" as string]: `${profileScore}` }} aria-label={t("Profil %{percent} tamamlandı", { percent: profileScore })}><b>{t("%{percent}", { percent: profileScore })}</b></span>
              </div>

              <form id="settings-info-form" className={st.form} onSubmit={handleSaveInfo}>
                <p className={k.sectionLabel}>{t("Kimlik")}</p>
                <div className={st.card}>
                  <div className={cx(k.fields, k.fields2)}>
                    <label className={k.field}><span className={k.label}>{t("İşletme adı *")}</span><input className={k.input} value={info.name} onChange={(e) => setInfoField("name", e.target.value)} required placeholder={t("Örn: Güzel Saçlar Kuaförü")} /></label>
                    <label className={k.field}><span className={k.label}>{t("Kategori *")}</span>
                      <select className={k.select} value={info.category} onChange={(e) => { setInfoField("category", e.target.value as BusinessCategory); setCategoryRequested(false); }}>
                        {categoryOptions.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}
                      </select>
                    </label>
                    {info.category === "diger" && (
                      <div className={cx(k.span2, st.categoryRequest)}>
                        <b>{t("Kategorin listede yok mu?")}</b>
                        <span>{t("İstediğin kategoriyi yaz; onay sonrası listeye eklenir ve profilin otomatik güncellenir.")}</span>
                        <div className={st.inline}>
                          <input className={k.input} value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} placeholder={t("Örn: Diş Kliniği, Müzik Stüdyosu...")} aria-label={t("Yeni kategori adı")} />
                          <button type="button" className={cx(k.btn, categoryRequested ? k.btnSoft : k.btnPrimary)} disabled={requestingCategory || !customCategory.trim() || categoryRequested} onClick={requestCategory}>
                            {requestingCategory ? <><LoaderCircle size={16} className={k.spin} aria-hidden /> {t("Gönderiliyor")}</> : categoryRequested ? <><CheckCircle2 size={16} aria-hidden /> {t("Gönderildi")}</> : <><Send size={16} aria-hidden /> {t("Onay iste")}</>}
                          </button>
                        </div>
                        {categoryRequested && <small>{t("İsteğiniz inceleniyor. Onaylanma sonrası kategoriniz otomatik olarak güncellenecektir.")}</small>}
                      </div>
                    )}
                    <label className={k.field}><span className={k.label}>{t("İşletme tipi")}</span>
                      <select className={k.select} value={info.businessType} onChange={(e) => setInfoField("businessType", e.target.value as BusinessType | "")}>
                        {BIZ_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}
                      </select>
                    </label>
                    <label className={k.field}><span className={k.label}>{t("Website")}</span><input className={k.input} type="url" inputMode="url" value={info.website} onChange={(e) => setInfoField("website", e.target.value)} placeholder="https://" /></label>
                    <label className={cx(k.field, k.span2)}><span className={k.label}>{t("Açıklama")}</span><textarea className={k.textarea} rows={3} value={info.description} onChange={(e) => setInfoField("description", e.target.value)} placeholder={t("İşletmenizi kısaca tanıtın...")} /><span className={k.help}>{t("{count} karakter · Keşfet ve mağaza sayfasında görünür.", { count: info.description.length })}</span></label>
                  </div>
                </div>

                <p className={k.sectionLabel}>{t("İletişim")}</p>
                <div className={st.card}>
                  <div className={cx(k.fields, k.fields2)}>
                    <label className={k.field}><span className={k.label}>{t("Telefon *")}</span><input className={k.input} type="tel" inputMode="tel" autoComplete="tel" value={info.phone} onChange={(e) => setInfoField("phone", e.target.value)} required placeholder="05XX XXX XX XX" /></label>
                    <label className={k.field}><span className={k.label}>{t("E-posta *")}</span><input className={k.input} type="email" inputMode="email" autoComplete="email" value={info.email} onChange={(e) => setInfoField("email", e.target.value)} required /></label>
                  </div>
                </div>

                <p className={k.sectionLabel}>{t("Konum")}</p>
                <div className={st.card}>
                  <div className={cx(k.fields, k.fields3)}>
                    <label className={k.field}><span className={k.label}>{t("Adres *")}</span><input className={k.input} value={info.address} onChange={(e) => setInfoField("address", e.target.value)} required placeholder={t("Cadde / Sokak / No")} /></label>
                    <div className={k.field}><label htmlFor="settings-city" className={k.label}>{t("Şehir *")}</label>
                      <CitySelect id="settings-city" value={info.city} onChange={(city) => { if (city !== info.city) setInfoField("district", ""); setInfoField("city", city); }} placeholder={t("Şehir seç veya yaz")} inputClassName={k.input} />
                    </div>
                    <div className={k.field}><label htmlFor="settings-district" className={k.label}>{t("İlçe *")}</label>
                      <DistrictSelect id="settings-district" city={info.city} value={info.district} onChange={(district) => setInfoField("district", district)} placeholder={t("İlçe seç veya yaz")} inputClassName={k.input} />
                    </div>
                  </div>
                  {business ? (
                    <BusinessLocationPicker
                      business={business}
                      onSaved={(geo) => setBusiness((prev) => prev ? { ...prev, geo } : prev)}
                    />
                  ) : null}
                </div>
                <p className={st.footnote}><ShieldCheck size={14} aria-hidden /> {t("Profil değişiklikleri süper admin onayından sonra yayınlanır; o zamana kadar mevcut profil yayında kalır.")}</p>
              </form>
            </>
          )}

          {activeTab === "gorseller" && (
            <>
              <Notice tone="accent" icon={Sparkles} title={t("Marka kalite rehberi · {count} varlık", { count: assetCount })}>
                {t("Net logo, yatay kapak ve gerçek işletme fotoğrafları keşfet görünümünüzü güçlendirir. Yüklenen görseller onaydan sonra yayınlanır.")}
              </Notice>
              <Panel title={t("Logo ve kapak")} icon={Images} description={t("Kare logo ve yatay (16:9) kapak önerilir.")}>
                <div className={st.uploadGrid}>
                  <ImageUploader
                    label={t("Logo")}
                    currentUrl={business?.logoUrl}
                    shape="square"
                    uploadFn={(file) => uploadBusinessImage(businessId!, "logo", file)}
                    onUpload={async (url) => {
                      await submitBusinessProfileChange(businessId!, { logoUrl: url });
                      setBusiness((prev) => prev ? { ...prev, profileReviewStatus: "pending" } : prev);
                      toast.success(t("Yeni logo onaya gönderildi."));
                    }}
                  />
                  <ImageUploader
                    label={t("Kapak Fotoğrafı")}
                    currentUrl={business?.coverUrl}
                    shape="wide"
                    uploadFn={(file) => uploadBusinessImage(businessId!, "cover", file)}
                    onUpload={async (url) => {
                      await submitBusinessProfileChange(businessId!, { coverUrl: url });
                      setBusiness((prev) => prev ? { ...prev, profileReviewStatus: "pending" } : prev);
                      toast.success(t("Yeni kapak görseli onaya gönderildi."));
                    }}
                  />
                </div>
              </Panel>
              <Panel title={t("Galeri")} icon={Images} description={t("{count} fotoğraf · İşletmenizin içinden gerçek kareler ekleyin.", { count: galleryBase.length })}>
                <div className={st.gallery}>
                  {galleryBase.map((url, i) => (
                    <figure key={url} className={st.galleryItem} data-pending={business?.galleryUrls?.includes(url) ? undefined : "true"}>
                      <Image src={url} alt={t("Galeri {number}", { number: i + 1 })} width={240} height={180} />
                      <button type="button" aria-label={t("Galeri {number} görselini kaldır", { number: i + 1 })} onClick={() => setGalleryToRemove(url)}><Trash2 size={15} aria-hidden /></button>
                    </figure>
                  ))}
                  {galleryBase.length < 12 ? <div className={st.galleryAdd}>
                    <ImageUploader
                      label=""
                      shape="square"
                      uploadFn={(file) => uploadBusinessImage(businessId!, "gallery", file)}
                      onUpload={async (url) => {
                        const updated = [...galleryBase, url].slice(0, 12);
                        await submitBusinessProfileChange(businessId!, { galleryUrls: updated });
                        setPendingGallery(updated);
                        setBusiness((prev) => prev ? { ...prev, profileReviewStatus: "pending" } : prev);
                        toast.success(t("Galeri görseli onaya gönderildi."));
                      }}
                    />
                  </div> : <p className={st.footnote}>{t("Galeride en fazla 12 görsel olabilir.")}</p>}
                </div>
              </Panel>
            </>
          )}

          {activeTab === "sosyal" && (
            <form id="settings-social-form" className={st.form} onSubmit={handleSaveSocial}>
              <div className={st.socialHealth}>
                <span className={k.panelIcon}><Share2 size={19} aria-hidden /></span>
                <span><small>{t("Dijital ayak izi")}</small><b>{socialCount ? t("{count} kanal müşterilere açık", { count: socialCount }) : t("Henüz kanal bağlanmadı")}</b></span>
                <i aria-hidden><em style={{ width: `${socialCount / 6 * 100}%` }} /></i>
              </div>
              <div className={st.card}>
                <div className={cx(k.fields, k.fields2)}>
                  {SOCIAL_FIELDS.map((item) => {
                    const connected = Boolean(social[item.key]?.trim());
                    return (
                      <label key={item.key} className={k.field}>
                        <span className={st.socialLabel}><span className={k.label}>{item.label}</span><span className={cx(k.pill, connected ? k.pillOk : undefined)}>{connected ? <><CheckCircle2 size={12} aria-hidden /> {t("Bağlı")}</> : t("Bekleniyor")}</span></span>
                        <input className={k.input} value={social[item.key] ?? ""} onChange={(e) => setSocial({ ...social, [item.key]: e.target.value })} placeholder={t(item.placeholder)} inputMode={item.key === "whatsapp" ? "tel" : "url"} />
                      </label>
                    );
                  })}
                </div>
              </div>
              <p className={st.footnote}><Globe2 size={14} aria-hidden /> {t("Kanallar kontrol sonrası mağaza profilinde yayınlanır.")}</p>
            </form>
          )}

          {activeTab === "randevu" && (
            <>
              <form id="settings-rules-form" className={st.form} onSubmit={handleSaveAppointment}>
                <p className={k.sectionLabel}>{t("Hazır profiller")}</p>
                <div className={st.presets}>
                  <button type="button" onClick={() => applyBookingPreset("flexible")}><Sparkles size={17} aria-hidden /><span><b>{t("Esnek")}</b><small>{t("Daha fazla müsaitlik")}</small></span></button>
                  <button type="button" onClick={() => applyBookingPreset("balanced")}><Gauge size={17} aria-hidden /><span><b>{t("Dengeli")}</b><small>{t("Önerilen düzen")}</small></span></button>
                  <button type="button" onClick={() => applyBookingPreset("protected")}><ShieldCheck size={17} aria-hidden /><span><b>{t("Korumalı")}</b><small>{t("Geniş hazırlık süresi")}</small></span></button>
                </div>

                <p className={k.sectionLabel}>{t("Online randevu")}</p>
                <div className={k.group}>
                  <ToggleRow title={t("Müşteri online randevusu")} note={t("Açıkken müşteriler mağaza sayfandan kendi randevularını oluşturabilir.")} checked={rules.allowOnlineBooking} onChange={(v) => setRule("allowOnlineBooking", v)} />
                  <ToggleRow title={t("Birden fazla hizmet seçimi")} note={t("Açıkken müşteri tek randevuda ana hizmetin yanına ek hizmet seçebilir (ör. saç kesimi + sakal). Süre ve fiyat toplanır, hepsini aynı uzman art arda yapar.")} checked={rules.allowMultiService} onChange={(v) => setRule("allowMultiService", v)} />
                  <ToggleRow title={t("Grup randevusu (2–3 kişi)")} note={t("Açıkken müşteri arkadaşlarıyla aynı saate birlikte randevu alabilir. Her kişi ayrı randevu olur ve o saatte boş olan uzmana atanır; ekipte aynı anda yeterli yer yoksa seçenek görünmez.")} checked={rules.allowGroup} onChange={(v) => setRule("allowGroup", v)} />
                </div>

                <p className={k.sectionLabel}>{t("Takvim penceresi")}</p>
                <div className={st.card}>
                  <div className={cx(k.fields, k.fields2)}>
                    <NumberField label={t("Minimum bildirim süresi")} unit={t("dk")} value={rules.minNotice} min={0} max={10080} onChange={(v) => setRule("minNotice", v)} help={t("Müşteri en az bu süre öncesinden randevu alabilir.")} />
                    <NumberField label={t("Maksimum ileri gün")} unit={t("gün")} value={rules.maxDaysAhead} min={1} max={365} onChange={(v) => setRule("maxDaysAhead", v)} help={t("Müşteri en fazla bu kadar gün sonrası için randevu alabilir.")} />
                    <label className={cx(k.field, k.span2)}><span className={k.label}>{t("Slot aralığı")}</span>
                      <div className={k.seg} role="group" aria-label={t("Slot aralığı")}>
                        {[10, 15, 20, 30, 60].map((value) => <button key={value} type="button" className={k.segBtn} aria-pressed={rules.slotInterval === value} onClick={() => setRule("slotInterval", value)}>{t("{minutes} dk", { minutes: value })}</button>)}
                      </div>
                    </label>
                  </div>
                </div>

                <p className={k.sectionLabel}>{t("Hazırlık süreleri (buffer)")}</p>
                <div className={st.card}>
                  <div className={cx(k.fields, k.fields2)}>
                    <NumberField label={t("Randevu öncesi hazırlık")} unit={t("dk")} value={rules.bufferBefore} min={0} max={180} onChange={(v) => setRule("bufferBefore", Math.max(0, v))} help={t("Hizmet başlamadan önce takvimde ayrılan süre.")} />
                    <NumberField label={t("Randevu sonrası buffer")} unit={t("dk")} value={rules.bufferAfter} min={0} max={180} onChange={(v) => setRule("bufferAfter", Math.max(0, v))} help={t("Temizlik, hazırlık veya mola için ayrılan süre.")} />
                  </div>
                </div>

                <p className={k.sectionLabel}>{t("İptal ve yeniden planlama")}</p>
                <div className={k.group}>
                  <ToggleRow title={t("İptal izni")} note={t("Müşteri randevuyu iptal edebilir")} checked={rules.allowCancel} onChange={(v) => setRule("allowCancel", v)} />
                  <ToggleRow title={t("Yeniden planlama")} note={t("Müşteri uygun başka saate geçebilir")} checked={rules.allowReschedule} onChange={(v) => setRule("allowReschedule", v)} />
                  <div className={cx(k.row, st.rowField)}>
                    <span className={k.rowText}><b>{t("İptal son tarihi")}</b><small>{t("Randevuya bu süreden az kala iptal kapanır.")}</small></span>
                    <span className={cx(k.inputAffix, st.rowInput)}><input className={k.input} type="number" inputMode="numeric" min={0} value={String(rules.cancelDeadline)} onChange={(e) => setRule("cancelDeadline", Number(e.target.value))} aria-label={t("İptal son tarihi (dakika)")} /><span>{t("dk")}</span></span>
                  </div>
                </div>

                <p className={k.sectionLabel}>{t("Müşteri SMS bildirimleri")}</p>
                <div className={k.group}>
                  {SMS_FIELDS.map(([key, label, note]) => (
                    <ToggleRow key={key} icon={MessageSquareText} title={t(label)} note={t(note)} checked={rules.smsPreferences[key] !== false} onChange={(checked) => setRule("smsPreferences", { ...rules.smsPreferences, [key]: checked })} />
                  ))}
                </div>
                <div className={k.group}>
                  <ToggleRow icon={MessageSquareText} title={t("Önce WhatsApp'tan gönder")}
                    note={t("Açık bildirimler önce WhatsApp'tan gider ve SMS kotanızdan düşmez; WhatsApp'ı olmayan müşteriye otomatik SMS gönderilir.")}
                    checked={rules.smsPreferences.whatsappFirst !== false}
                    onChange={(checked) => setRule("smsPreferences", { ...rules.smsPreferences, whatsappFirst: checked })} />
                  <ToggleRow icon={MessageSquareText} title={t("İşlem sonrası memnuniyet mesajı")}
                    note={t("Randevu tamamlandıktan 2 saat sonra müşteriye WhatsApp'tan teşekkür ve tek soruluk memnuniyet mesajı gider. Yanıtlar Yorumlar sayfasında görünür; Instagram hesabınız varsa teşekkür mesajında takip düğmesi çıkar.")}
                    checked={rules.smsPreferences.followUp !== false}
                    onChange={(checked) => setRule("smsPreferences", { ...rules.smsPreferences, followUp: checked })} />
                </div>
                <p className={st.footnote}><ShieldCheck size={14} aria-hidden /> {t("Doğrulama kodu SMS’i güvenlik nedeniyle her zaman açıktır. WhatsApp kanalı platformda etkinleştirilene kadar tüm bildirimler SMS ile gider.")}</p>

                <div className={st.rulePreview}>
                  <Clock3 size={20} aria-hidden />
                  <span><small>{t("Canlı kural özeti")}</small><b>{t("Müşteri en erken {minutes} dk sonra, en fazla {days} gün ileriye randevu alabilir.", { minutes: rules.minNotice, days: rules.maxDaysAhead })}</b><em>{t("{buffer} dk toplam hazırlık · {slot} dk slot", { buffer: rules.bufferBefore + rules.bufferAfter, slot: rules.slotInterval })} · {rules.allowCancel ? t("iptal {minutes} dk öncesine kadar", { minutes: rules.cancelDeadline }) : t("iptal kapalı")}</em></span>
                </div>
              </form>

              {business && (
                <div className={st.mounted}>
                  <p className={k.sectionLabel}>{t("Canlı sıra ve müsaitlik")}</p>
                  <LiveQueueSettings business={business} onChanged={(liveQueueEnabled) =>
                    setBusiness((current) => current ? { ...current, liveQueueEnabled } : current)} />
                  <BusinessAvailabilitySettings business={business} onChanged={(setting, value) =>
                    setBusiness((current) => current ? { ...current, [setting]: value } : current)} />
                  <p className={k.sectionLabel}>{t("Randevu formu")}</p>
                  <BusinessBookingFieldsEditor business={business} />
                </div>
              )}
              <div className={st.mounted}>
                <p className={k.sectionLabel}>{t("Bildirimler")}</p>
                <PushToggleCard audience="business" />
                <NotificationSoundSection />
                <div className={k.group}><CompanionToggleRow /></div>
              </div>
            </>
          )}

          {activeTab === "gorunum" && <AppearanceSection />}

          {saveBar}
        </div>
      </div>

      <ConfirmSheet
        open={Boolean(galleryToRemove)}
        title={t("Görsel galeriden kaldırılsın mı?")}
        description={t("Değişiklik onaya gönderilir; onaylandığında görsel mağaza profilinizden kalkar.")}
        confirmLabel={t("Kaldır")}
        busy={removingGallery}
        onConfirm={removeGalleryImage}
        onClose={() => setGalleryToRemove(null)}
      >
        {galleryToRemove ? <Image className={st.confirmPreview} src={galleryToRemove} alt="" width={320} height={200} /> : null}
      </ConfirmSheet>
    </StudioPage>
  );
}

/** Herkese açık sayfalardaki işletme yardımcısı (canlı randevu zili + mini panel); cihaz başına tercih. */
function CompanionToggleRow() {
  const t = useT();
  const hidden = useCompanionHidden();
  return (
    <ToggleRow
      icon={Store}
      title={t("Sitede işletme yardımcısı")}
      note={t("Giriş yapmışken ana sayfa, keşfet ve mağaza sayfalarında yeni randevu zili, bildirim kartı ve mini panel (bu cihaz).")}
      checked={!hidden}
      onChange={(checked) => setCompanionHidden(!checked)}
    />
  );
}

function NumberField({ label, unit, value, min, max, onChange, help }: { label: string; unit: string; value: number; min?: number; max?: number; onChange: (value: number) => void; help?: string }) {
  return (
    <label className={k.field}>
      <span className={k.label}>{label}</span>
      <span className={k.inputAffix}>
        <input className={k.input} type="number" inputMode="numeric" value={String(value)} min={min} max={max} onChange={(e) => onChange(Number(e.target.value))} />
        <span>{unit}</span>
      </span>
      {help ? <span className={k.help}>{help}</span> : null}
    </label>
  );
}
