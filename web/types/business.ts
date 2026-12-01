import type { EntityBase } from "@/types/common";
import type { AnyPlanType } from "@/constants/plans";

export type BusinessCategory =
  | "kuafor"
  | "berber"
  | "guzellik"
  | "nail"
  | "spor"
  | "danismanlik"
  | "veteriner"
  | "servis"
  | "saglik"
  | "egitim"
  | "diger"
  | (string & {}); // Allow dynamic categories from Firestore

export type BusinessStatus =
  | "draft"
  | "pending_review"
  | "active"
  | "suspended"
  | "rejected";

export type BusinessType = "kadin" | "erkek" | "unisex";

export interface SocialMediaLinks {
  instagram?: string;
  facebook?: string;
  twitter?: string;
  tiktok?: string;
  youtube?: string;
  whatsapp?: string;
}

export interface SmsPreferences {
  confirmation?: boolean;
  reminder?: boolean;
  cancellation?: boolean;
  reschedule?: boolean;
  /** true: bildirimler önce WhatsApp'tan gider; ulaşmazsa otomatik SMS (platform WhatsApp kanalı açıksa). */
  whatsappFirst?: boolean;
  /** false: işlem sonrası WhatsApp memnuniyet mesajı gönderilmez (varsayılan açık). */
  followUp?: boolean;
}

export interface DaySchedule {
  day: number;
  isOpen: boolean;
  start: string;
  end: string;
  breakStart?: string;
  breakEnd?: string;
}

export interface SpecialDay extends EntityBase {
  date: string;
  type: "holiday" | "leave" | "closed" | "custom";
  start?: string;
  end?: string;
  description?: string;
  staffId?: string;
}

export interface Business extends EntityBase {
  ownerUid: string;
  /** Parent company. Legacy businesses may not have this until their first branch is added. */
  organizationId?: string;
  organizationName?: string;
  headquartersBusinessId?: string;
  branchNumber?: number;
  branchCode?: string;
  isHeadquarters?: boolean;
  slug: string;
  name: string;
  description?: string;
  category: BusinessCategory;
  businessType?: BusinessType;
  phone: string;
  email: string;
  website?: string;
  address: string;
  city: string;
  district: string;
  /** Adresten sunucuda bulunur (functions businessGeocode); istemci yazamaz. */
  geo?: { lat: number; lng: number; precision: "pin" | "address" | "district" | "city" };
  logoUrl?: string;
  coverUrl?: string;
  galleryUrls?: string[];
  socialMedia?: SocialMediaLinks;
  isPublished: boolean;
  /** Süper admin gizledi: keşif/arama/sitemap dışında; doğrudan link açık, arama motorlarına kapalı. */
  hiddenFromDiscovery?: boolean;
  status: BusinessStatus;
  approvalStatus?: "pending" | "approved" | "rejected";
  profileReviewStatus?: "pending" | "approved" | "rejected";
  profileReviewRequestId?: string;
  profileReviewNote?: string;
  storePosition?: number;
  isSuspended?: boolean;
  /** Kampanya çarkının vitrin özeti (sunucu yazar; olasılık içermez). Yoksa çark kapalı. */
  spinWheelPublic?: import("@/features/campaign-wheel/wheel-domain").PublicWheel | null;
  /** Opt-in for Live Queue. Missing means disabled. */
  liveQueueEnabled?: boolean;
  /** Temporary intake pause. Existing queue entries stay active. */
  liveQueueIntakePaused?: boolean;
  availabilityAlertsEnabled?: boolean;
  lastMinuteSlotsEnabled?: boolean;
  /** Whether customers can create appointments from the public storefront. */
  allowOnlineBooking?: boolean;
  /** Müşteri tek randevuda birden fazla hizmet seçebilir mi? (yoksa açık) */
  allowMultiServiceBooking?: boolean;
  /** Müşteri aynı saate kendisiyle birlikte 2–3 kişilik grup randevusu alabilir mi? (yoksa açık) */
  allowGroupBooking?: boolean;
  onboardingGoals?: string[];
  appointmentManagers?: "owner" | "team";
  dailyAppointmentVolume?: "0-5" | "6-10" | "11-20" | "21+";
  minimumBookingNoticeMinutes: number;
  maximumBookingDaysAhead: number;
  appointmentBufferMinutes: number;
  bufferBeforeMinutes?: number;
  bufferAfterMinutes?: number;
  slotIntervalMinutes: number;
  allowCancellation?: boolean;
  allowReschedule?: boolean;
  cancellationDeadlineMinutes?: number;
  smsPreferences?: SmsPreferences;
  rating: number;
  reviewCount: number;
  plan: AnyPlanType;
  isVerified?: boolean;
  adminNote?: string;
  /** Access metadata for the currently signed-in user; not persisted on the business. */
  currentUserRole?: "owner" | "admin" | "manager" | "staff";
  currentStaffId?: string;
  currentPermissions?: {
    manageOwnCalendar?: boolean;
    viewCustomers?: boolean;
    manageAppointments?: boolean;
    manageCheckout?: boolean;
    manageCatalog?: boolean;
    managePackages?: boolean;
    manageFinance?: boolean;
  };
}
