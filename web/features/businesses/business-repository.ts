import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import { getFirebaseApp } from "@/lib/firebase/client";
import { tk } from "@/i18n/config";
import { getDb } from "@/lib/firebase/firestore";
import { mapDoc } from "@/lib/firebase/mapper";
import type { Business, DaySchedule } from "@/types/business";
import { readAttribution, readMetaCookies, trackPixel } from "@/features/attribution/attribution";
import { readReferralCode, saveReferralCode } from "@/features/referral/referral";

export interface OnboardingInput {
  ownerUid: string;
  parentBusinessId?: string;
  name: string;
  category: string;
  businessType?: "kadin" | "erkek" | "unisex";
  phone: string;
  email: string;
  address: string;
  city: string;
  district: string;
  logoUrl?: string;
  coverUrl?: string;
  description?: string;
  slug: string;
  workingHours: DaySchedule[];
  onboardingGoals?: string[];
  appointmentManagers?: "owner" | "team";
  dailyAppointmentVolume?: "0-5" | "6-10" | "11-20" | "21+";
  allowOnlineBooking?: boolean;
}

const STAFF_INVITE_BUSINESS_KEY = "sr.staffInviteBusiness";

/** Davet bağlantısındaki işletme (?isletme=) oturum boyunca saklanır; erişim onarımında ipucu olur. */
export function rememberInvitedBusiness(): string {
  if (typeof window === "undefined") return "";
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("isletme") ?? "";
    if (/^[A-Za-z0-9_-]{1,128}$/.test(fromUrl)) window.sessionStorage.setItem(STAFF_INVITE_BUSINESS_KEY, fromUrl);
    return window.sessionStorage.getItem(STAFF_INVITE_BUSINESS_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * Çalışana bağlı hesabın üyelik kaydı eksikse sunucuda onarır (ör. çoğaltılmış kayıt arşivlenirken silinmiş).
 * Sunucu yalnız işletmenin bu hesaba bağladığı aktif çalışan kayıtlarını dikkate alır.
 */
export async function restoreStaffAccess(): Promise<number> {
  const callable = httpsCallable<{ businessId?: string }, { restored?: number }>(getFunctions(getFirebaseApp(), "europe-west1"), "restoreStaffAccess");
  const hint = rememberInvitedBusiness();
  const result = await callable(hint ? { businessId: hint } : {});
  return Number(result.data?.restored) || 0;
}

export async function getBusinessesForUser(uid: string): Promise<Business[]> {
  const db = getDb();
  try {
    const memberQuery = query(
      collectionGroup(db, "members"),
      where("uid", "==", uid)
    );
    const memberSnap = await getDocs(memberQuery);

    const businesses = await Promise.all(
      memberSnap.docs.map(async (member) => {
        const businessRef = member.ref.parent.parent;
        if (!businessRef) return null;
        const businessSnap = await getDoc(businessRef);
        if (!businessSnap.exists()) return null;
        const access = member.data();
        return {
          id: businessSnap.id,
          ...(businessSnap.data() as Omit<Business, "id">),
          currentUserRole: String(access.role ?? "staff") as Business["currentUserRole"],
          currentStaffId: typeof access.staffId === "string" ? access.staffId : undefined,
          currentPermissions: access.permissions ?? undefined,
        };
      })
    );

    const rows = (businesses.filter(Boolean) as Business[]).filter((business) => business.status !== "suspended" && business.isSuspended !== true);
    if (rows.length > 0) return rows;
  } catch {
    // Fallback below covers environments where collectionGroup permissions/indexes are not ready.
  }

  const ownerSnap = await getDocs(
    query(collection(db, "businesses"), where("ownerUid", "==", uid))
  );

  const ownerBusinesses = ownerSnap.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<Business, "id">),
    currentUserRole: "owner" as const,
  })).filter((business) => business.status !== "suspended" && business.isSuspended !== true);

  await Promise.all(
    ownerBusinesses.map(async (business) => {
      const memberRef = doc(db, "businesses", business.id, "members", uid);
      const memberSnap = await getDoc(memberRef);
      if (memberSnap.exists()) return;

      await setDoc(memberRef, {
        uid,
        role: "owner",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    })
  );

  return ownerBusinesses;
}

export async function getBusinessBySlug(slug: string): Promise<Business | null> {
  const db = getDb();
  const slugRef = doc(db, "businessSlugs", slug);
  const slugSnap = await getDoc(slugRef);
  if (!slugSnap.exists()) return null;
  const businessId = String(slugSnap.data().businessId ?? "");
  if (!businessId) return null;

  const businessRef = doc(db, "businesses", businessId);
  const businessSnap = await getDoc(businessRef);
  if (!businessSnap.exists()) return null;

  const data = businessSnap.data() as Omit<Business, "id"> & {
    coverImageUrl?: string;
    coverPhotoUrl?: string;
  };

  return {
    id: businessSnap.id,
    ...data,
    // Preserve older records and ensure a strong storefront visual even when
    // only a gallery image was uploaded before the cover field was introduced.
    coverUrl:
      data.coverUrl ||
      data.coverImageUrl ||
      data.coverPhotoUrl ||
      data.galleryUrls?.[0],
  };
}

export interface CreateBusinessResult {
  businessId: string;
  organizationId?: string;
  status: "active" | "pending_review";
  requiresApproval: boolean;
  storePosition: number;
}

export async function createBusinessFromOnboarding(input: OnboardingInput): Promise<CreateBusinessResult> {
  const callable = httpsCallable(getFunctions(getFirebaseApp(), "europe-west1"), "createBusiness");
  // Reklam takibi: sitede yakalanan utm_* bilgisi (yoksa null) — sunucu doğrular, işletme belgesine yazılmaz.
  // Arkadaşını getir: davet linkiyle (?ref=) gelinmişse kod ilk mağazayla gönderilir; sunucu doğrular.
  const referralCode = input.parentBusinessId ? null : readReferralCode();
  const result = await callable({ ...input, attribution: readAttribution(), ...readMetaCookies(), ...(referralCode ? { referralCode } : {}) });
  const data = result.data as Partial<CreateBusinessResult>;
  if (!data.businessId) throw new Error(tk("İşletme oluşturulamadı."));
  // Sunucu aynı event_id (işletme kimliği) ile Conversions API'ye bildirir; Meta ikisini tek sayar.
  if (!input.parentBusinessId) trackPixel("CompleteRegistration", data.businessId);
  if (referralCode) saveReferralCode(null);
  return {
    businessId: data.businessId,
    organizationId: typeof data.organizationId === "string" ? data.organizationId : undefined,
    status: data.status === "pending_review" ? "pending_review" : "active",
    requiresApproval: data.requiresApproval === true,
    storePosition: Number(data.storePosition ?? 1),
  };
}

export async function listBusinessWorkingHours(businessId: string) {
  const db = getDb();
  const ref = collection(db, "businesses", businessId, "workingHours");
  const snap = await getDocs(ref);
  return snap.docs.map((item) => {
    const row = mapDoc<Record<string, unknown>>(item);
    return {
      day: Number(row.day ?? 0),
      isOpen: Boolean(row.isOpen),
      start: String(row.start ?? "09:00"),
      end: String(row.end ?? "18:00"),
      breakStart: row.breakStart ? String(row.breakStart) : undefined,
      breakEnd: row.breakEnd ? String(row.breakEnd) : undefined,
    };
  });
}

export async function createSpecialDay(
  businessId: string,
  data: { date: string; type: string; start?: string; end?: string; description?: string }
) {
  const db = getDb();
  // Firestore undefined alan kabul etmez: boş açıklama/saat alanları hiç yazılmaz.
  const fields = Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
  await addDoc(collection(db, "businesses", businessId, "specialDays"), {
    ...fields,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/* ─── New functions for dashboard upgrade ─── */

export async function getBusinessById(businessId: string): Promise<Business | null> {
  const db = getDb();
  const ref = doc(db, "businesses", businessId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Business, "id">) };
}

export async function updateBusiness(
  businessId: string,
  data: Record<string, unknown>
): Promise<void> {
  const db = getDb();
  // Filter out undefined values — Firestore rejects them
  const cleanData: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      cleanData[key] = value;
    }
  }
  await updateDoc(doc(db, "businesses", businessId), {
    ...cleanData,
    updatedAt: serverTimestamp(),
  });
}

export async function updateWorkingHours(
  businessId: string,
  hours: DaySchedule[]
): Promise<void> {
  const db = getDb();
  const batch = writeBatch(db);

  // Delete existing working hours
  const existingRef = collection(db, "businesses", businessId, "workingHours");
  const existingSnap = await getDocs(existingRef);
  existingSnap.docs.forEach((d) => batch.delete(d.ref));

  // Create new working hours
  hours.forEach((schedule) => {
    const newRef = doc(collection(db, "businesses", businessId, "workingHours"));
    batch.set(newRef, {
      ...schedule,
      staffId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  await batch.commit();
}

export async function listSpecialDays(businessId: string) {
  const db = getDb();
  const ref = collection(db, "businesses", businessId, "specialDays");
  const snap = await getDocs(ref);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Array<{
    id: string;
    date: string;
    type: string;
    description?: string;
    start?: string;
    end?: string;
  }>;
}

export async function deleteSpecialDay(businessId: string, specialDayId: string): Promise<void> {
  const db = getDb();
  await deleteDoc(doc(db, "businesses", businessId, "specialDays", specialDayId));
}
