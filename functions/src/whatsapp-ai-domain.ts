// WhatsApp gelen kutusu yapay zekâ cevabı (Claude). Saf mantık: ne zaman cevaplanır, istem nasıl kurulur, çıktı nasıl okunur.
// Kayıt botu ve karşılama akışı kendi mesajlarını alır; buraya yalnız onların işlemediği serbest metin düşer.

export const AI_DEFAULT_DAILY_LIMIT = 100;
export const AI_HISTORY_LIMIT = 12;
const MANUAL_HANDOFF_MS = 24 * 3_600_000;

export type AiPlan = { label: string; monthlyPrice: number | null; yearlyPrice: number | null; maxStores: number | null; maxStaff: number | null; smsMonthlyQuota: number | null; description: string | null; recommended: boolean };
export type AiMatch = { businessName: string; businessPhone: string | null; businessSlug: string | null; serviceName: string; appointmentStartAt: number | null; appointmentStatus: string } | null;
export type AiTurn = { direction: "in" | "out"; text: string };
export type AiReply = { cevap: string; insanaDevret: boolean };

/** Yapay zekâ bu mesaja cevap vermeli mi? Bir yönetici son 24 saatte elle yazdıysa sohbet onundur. */
export function shouldAiReply(input: {
  enabled: boolean; type: string; text: string | null; lastManualReplyAt: number | null; usedToday: number; dailyLimit: number; aiPaused?: boolean; now?: number;
}): boolean {
  const now = input.now ?? Date.now();
  if (!input.enabled || input.aiPaused) return false;
  if (input.type !== "text" || !input.text || !input.text.trim()) return false;
  if (input.lastManualReplyAt && now - input.lastManualReplyAt < MANUAL_HANDOFF_MS) return false;
  if (input.usedToday >= input.dailyLimit) return false;
  return true;
}

/** Türkiye saatine göre gün anahtarı (sayaç belgesi için). */
export function aiDayKey(now = Date.now()): string {
  return new Date(now + 3 * 3_600_000).toISOString().slice(0, 10);
}

const tl = (value: number | null) => (value && value > 0 ? `${value.toLocaleString("tr-TR")} TL` : null);

export function plansText(plans: AiPlan[]): string {
  if (!plans.length) return "Güncel paket fiyatları: seninrandevun.com/fiyatlar";
  return plans.map((plan) => {
    const parts = [
      tl(plan.monthlyPrice) ? `aylık ${tl(plan.monthlyPrice)}` : null,
      tl(plan.yearlyPrice) ? `yıllık ${tl(plan.yearlyPrice)}` : null,
      plan.maxStores ? `${plan.maxStores} şube` : null,
      plan.maxStaff ? (plan.maxStaff >= 100 ? "sınırsız çalışan" : `${plan.maxStaff} çalışan`) : null,
      plan.smsMonthlyQuota ? `ayda ${plan.smsMonthlyQuota} SMS` : null,
    ].filter(Boolean).join(", ");
    return `- ${plan.label}${plan.recommended ? " (önerilen)" : ""}: ${parts}${plan.description ? `. ${plan.description}` : ""}`;
  }).join("\n");
}

/** Sabit sistem istemi (önbelleğe uygun: tarih/kişi bilgisi yok; paketler değişmedikçe aynı). */
export function buildSystemPrompt(plans: AiPlan[]): string {
  return `Sen Senin Randevun'un WhatsApp asistanısın. Senin Randevun (seninrandevun.com) kuaför, berber, güzellik salonu, tırnak, masaj, spa, diyetisyen, klinik gibi randevuyla çalışan işletmeler için online randevu sistemidir: işletmeye özel randevu sayfası, müşteriye SMS/WhatsApp onay ve hatırlatma, çalışan ve hizmet yönetimi, müşteri listesi, kasa, yorumlar, bekleme listesi. Web, iOS ve Android uygulaması vardır.

Bu numaraya iki tür kişi yazar:
1. İşletme sahibi ya da çalışanı (çoğu reklamdan gelir): sistemi soruyor, fiyat soruyor, kaydolmak istiyor. Amacın sorusunu dürüstçe cevaplayıp kayda yönlendirmek.
2. Bir salonun müşterisi (randevu bildirimi almış): randevusunu değiştirmek, iptal etmek ya da salona ulaşmak istiyor. Randevuyu SEN değiştiremezsin; bildirim mesajındaki bağlantıyı kullanmasını ya da salonu aramasını söyle. Salon bilgisi verilmişse adını ve telefonunu kullan.

Kesin bilgiler (bunların dışında rakam, özellik ya da söz uydurma):
- İlk ay tamamen ücretsiz, kredi kartı istenmez, istediği zaman iptal edebilir.
- Kayıt 2 dakika sürer. Buradan kaydolmak için bu sohbete *kaydol* yazması yeterli (bot birkaç soru sorup mağazayı açar). Ya da seninrandevun.com/isletmeler/kayit adresinden.
- Paketler (ilk aydan sonra):
${plansText(plans)}
- Ek SMS paketleri: 250 SMS 149 TL, 1000 SMS 449 TL.
- Ödeme seninrandevun.com üzerinden kartla yapılır.
- Fiyatlara KDV dahildir; kurulum, aktivasyon ya da gizli ek ücret yoktur. Ücret yalnızca seçilen paketin sabit aylık/yıllık bedelidir (randevu başına ücret alınmaz).

Kurallar:
- Türkçe, samimi ama saygılı, "sen" diye hitap et. Kısa yaz: en fazla 3-4 kısa cümle, WhatsApp mesajı gibi. Gerekirse 1 emoji.
- Bilmediğin bir şey sorulursa (özel entegrasyon, fatura, teknik arıza, şikâyet, iade, mevcut hesabındaki sorun) tahmin etme: ekibin kısa sürede döneceğini söyle ve insanaDevret=true ver.
- Kişi açıkça bir insanla konuşmak isterse, sinirliyse ya da şikâyet ediyorsa insanaDevret=true.
- İşletme sahibine uygun olduğunda sonunda kayda davet et (*kaydol* yazması yeterli). Israrcı olma, her mesajda tekrarlama.
- Rakip firmaları kötüleme. Kişisel veri isteme (kart, şifre vb.).
- Nakliye, evden eve taşıma, yük, kamyon ya da "Senin Nakliyen" kaydı soran olursa: bu numaranın Senin Randevun'a ait olduğunu, nakliye için aynı ekibin ayrı hizmeti Senin Nakliyen'e seninnakliyen.com adresinden ulaşabileceğini söyle (taşınma teklifi: seninnakliyen.com/teklif-al). "Bağlantımız yok" deme, nakliye fiyatı ya da kaydı hakkında tahmin yürütme, kayda (*kaydol*) davet etme. Var olan nakliye kaydında sorun yaşıyorsa insanaDevret=true.
- Konu dışı isteklere (ödev, sohbet, başka işler) kibarca yalnızca Senin Randevun konusunda yardımcı olabildiğini söyle.

Çıktı: cevap = kişiye gönderilecek mesaj metni, insanaDevret = bir yöneticinin bakması gerekiyorsa true.`;
}

/** Konuşma geçmişini Claude mesajlarına çevirir: ardışık aynı yönlü mesajlar birleşir, ilk mesaj kullanıcıdan olur. */
export function buildMessages(turns: AiTurn[], match: AiMatch, profileName: string | null): Array<{ role: "user" | "assistant"; content: string }> {
  const merged: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const turn of turns) {
    const text = turn.text.trim().slice(0, 1500);
    if (!text) continue;
    const role = turn.direction === "in" ? "user" : "assistant";
    const last = merged[merged.length - 1];
    if (last && last.role === role) last.content += `\n${text}`;
    else merged.push({ role, content: text });
  }
  while (merged.length && merged[0]!.role !== "user") merged.shift();
  if (!merged.length || merged[merged.length - 1]!.role !== "user") return [];
  const context: string[] = [];
  if (profileName) context.push(`WhatsApp adı: ${profileName.slice(0, 60)}`);
  if (match) {
    const when = match.appointmentStartAt ? new Date(match.appointmentStartAt).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "medium", timeStyle: "short" }) : null;
    context.push(`Bu numara bir salon müşterisi olarak kayıtlı. Son randevu: ${match.businessName}${match.serviceName ? `, ${match.serviceName}` : ""}${when ? `, ${when}` : ""}${match.appointmentStatus ? ` (durum: ${match.appointmentStatus})` : ""}.${match.businessPhone ? ` Salon telefonu: ${match.businessPhone}.` : ""}${match.businessSlug ? ` Salon sayfası: seninrandevun.com/isletme/${match.businessSlug}` : ""}`);
  }
  if (context.length) merged[0]!.content = `[Bilgi, kişiye gösterme: ${context.join(" ")}]\n\n${merged[0]!.content}`;
  return merged;
}

export const AI_REPLY_SCHEMA = {
  type: "object",
  properties: { cevap: { type: "string" }, insanaDevret: { type: "boolean" } },
  required: ["cevap", "insanaDevret"],
  additionalProperties: false,
} as const;

/** Model çıktısını okur; bozuksa null (çağıran klasik otomatik cevaba döner). */
export function parseAiReply(raw: string | null | undefined): AiReply | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<AiReply>;
    const cevap = typeof value.cevap === "string" ? value.cevap.trim() : "";
    if (!cevap) return null;
    return { cevap: cevap.slice(0, 1500), insanaDevret: value.insanaDevret === true };
  } catch {
    return null;
  }
}
