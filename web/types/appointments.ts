import type { EntityBase } from "@/types/common";
import type { ServicePriceType } from "@/types/service";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

export type PaymentStatus = "unpaid" | "deposit_paid" | "paid" | "refunded";

export type AppointmentSource = "online" | "dashboard" | "phone" | "walk_in";

export interface AppointmentServiceLine {
  serviceId: string;
  name: string;
  price: number;
  durationMinutes: number;
  /** Müşterinin online seçtiği ek hizmette: sabit değilse fiyat tipi (yoksa sabit). */
  priceType?: ServicePriceType;
  priceMax?: number;
  variantId?: string;
}

export interface Appointment extends EntityBase {
  businessId: string;
  staffId: string;
  serviceId: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  notes?: string;
  publicToken?: string;
  /** false: panelden açılmış randevuda müşteriye SMS/WhatsApp gönderilmez. */
  customerNotify?: boolean;
  serviceName?: string;
  /** Hizmet adının randevu anındaki dil karşılıkları (ör. { en: "Haircut · Long hair" }). */
  serviceNameTranslations?: Partial<Record<string, string>>;
  serviceVariantId?: string;
  serviceVariantName?: string;
  /** Randevu anındaki fiyat tipi; "fixed" dışındakilerde kesin tutar iş bitince girilir. */
  servicePriceType?: "fixed" | "from" | "range" | "quote";
  servicePriceMax?: number;
  /** Birden fazla hizmetli randevuda ana hizmetin fiyat tipi; varsa servicePriceType/Max toplamın tipidir. */
  primaryServicePriceType?: ServicePriceType;
  primaryServicePriceMax?: number;
  /** Kesin tutar girildi (tahsilat veya tamamlama sırasında). */
  servicePriceFinal?: boolean;
  staffName?: string;
  /** Original booked service snapshots, retained while extra services change totals. */
  primaryServicePrice?: number;
  primaryServiceDurationMinutes?: number;
  /** Services performed in addition to the originally booked service. */
  additionalServices?: AppointmentServiceLine[];
  servicePrice?: number;
  serviceDurationMinutes?: number;
  /** Kampanya çarkı ödülü (online randevuda otomatik bağlanır, adisyonda düşülür). */
  campaignPrize?: {
    spinId: string;
    code: string | null;
    type: "percent" | "amount" | "free_service" | "points" | "none";
    value: number;
    label: string;
    serviceId: string | null;
    serviceName: string | null;
    text: string;
    estimatedDiscount: number;
  };
  source?: AppointmentSource;
  checkoutReceiptId?: string;
  paidAmount?: number;
  remainingAmount?: number;
  paymentMethod?: "cash" | "card" | "transfer" | "other";
  checkedOutAt?: string;
  /** Müşterinin kendi yaptığı saat değişikliği sayısı (sunucu en fazla 3'e izin verir). */
  rescheduleCount?: number;
  lastRescheduledBy?: "customer" | "business";
  /** İşletmenin onaylı ek randevu alanlarına verilen yanıtlar. */
  customFields?: AppointmentCustomFieldValue[];
  /** Müşterinin biletten paylaştığı varış durumu (yalnız sunucu yazar). */
  arrival?: { status: "on_the_way" | "late"; delayMinutes: number; updatedAt?: string | null };
  /** İşletmenin bildirdiği gecikme (dk; yalnız sunucu yazar). */
  businessDelay?: { minutes: number; updatedAt?: string | null };
  arrivalUpdates?: number;
  maxArrivalUpdates?: number;
}

export interface AppointmentCustomFieldValue {
  id: string;
  label: string;
  type: "number" | "select" | "text" | "textarea" | "checkbox";
  value: string | number | boolean;
}

export interface AppointmentCreateInput {
  businessId: string;
  staffId: string;
  serviceId: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  notes?: string;
  startAtMillis: number;
  /** Seçenekli hizmette seçilen seçenek. */
  variantId?: string;
  /** Ek alan değerleri (alan id → değer). Gönderildiğinde sunucu zorunlu alanları denetler. */
  customFields?: Record<string, string | number | boolean>;
  /** Ana hizmetin yanına seçilen ek hizmetler (tek randevuda art arda yapılır). */
  additionalServices?: Array<{ serviceId: string; variantId?: string }>;
  /** Grup randevusu: randevuyu alan dahil kişi sayısı (2–3). Arkadaşlar aynı saate ayrı randevu alır. */
  partySize?: number;
  /** Arkadaş adları (isteğe bağlı, partySize − 1 kadar). */
  companionNames?: string[];
}

export interface DashboardAppointmentCreateInput {
  businessId: string;
  startAtMillis: number;
  customerName?: string;
  serviceId?: string;
  /** Seçenekli hizmette seçilen seçenek. */
  variantId?: string;
  staffId?: string;
  /** Müşteri telefonu (Türkiye); verilirse müşteri kartı oluşur, onay/hatırlatma gider. */
  customerPhone?: string;
  /** İşletmenin randevu notu (müşteriye gösterilmez). */
  notes?: string;
  /** false: telefon kayıtlı ama müşteriye SMS/WhatsApp gönderilmez. */
  notifyCustomer?: boolean;
}

export interface DashboardAppointmentCreateResult {
  appointmentId: string;
  publicToken: string | null;
  /** Numara uygulama hesabı olan bir müşteriye ait; randevu onun hesabında da görünür. */
  linkedAccount: boolean;
}

export interface DashboardAppointmentUpdateInput extends DashboardAppointmentCreateInput {
  appointmentId: string;
}
