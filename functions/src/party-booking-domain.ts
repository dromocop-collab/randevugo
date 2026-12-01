/**
 * Grup randevusu: müşteri kendisiyle birlikte 1–2 arkadaşına aynı saate randevu alır.
 * Her kişi ayrı randevudur (aynı hizmet); arkadaşlar o saatte boş yeri olan uzmanlara dağıtılır.
 * Boş yer = uzmanın "aynı anda kaç randevu" kapasitesi − o aralıkta süren randevu sayısı.
 */
export const MAX_PARTY_SIZE = 3;

/** İstemcinin gönderdiği kişi sayısı: yoksa/bozuksa 1 (eski istemciler), en fazla MAX_PARTY_SIZE. */
export function normalizePartySize(value: unknown): number {
  const size = Math.floor(Number(value));
  if (!Number.isFinite(size) || size < 1) return 1;
  return Math.min(MAX_PARTY_SIZE, size);
}

/** Arkadaş adları (isteğe bağlı): kişi sayısı − 1 kadar, her biri en fazla 80 karakter. */
export function normalizeCompanionNames(value: unknown, partySize: number): string[] {
  const rows = Array.isArray(value) ? value : [];
  return Array.from({ length: Math.max(0, partySize - 1) }, (_, index) => {
    const raw = rows[index];
    return typeof raw === "string" ? raw.trim().replace(/\s+/g, " ").slice(0, 80) : "";
  });
}

/** Arkadaş randevusunda görünecek ad: verilen ad ya da "Ayşe Yılmaz · 2. kişi". */
export function companionDisplayName(bookerName: string, name: string, index: number): string {
  if (name.trim().length >= 2) return name.trim().slice(0, 80);
  return `${bookerName.trim().slice(0, 64) || "Misafir"} · ${index + 2}. kişi`;
}

/** İşletme anahtarı ve ekip kapasitesine göre en fazla kaç kişilik grup alınabilir (1 = grup kapalı). */
export function maxPartySizeFor(groupEnabled: boolean, capacities: number[]): number {
  if (!groupEnabled) return 1;
  const total = capacities.reduce((sum, value) => sum + Math.max(0, Math.floor(value)), 0);
  return total >= 2 ? Math.min(MAX_PARTY_SIZE, total) : 1;
}

export type SeatMap = Map<number, number>;
export type PartyPrimary = { staffId: string | null; seats: SeatMap; load: number };
export type PartyPoolMember = { staffId: string | null; seats: SeatMap };

/**
 * Grubun sığdığı saatler. primary: randevuyu alan kişinin olabileceği uzmanlar (ek hizmetli süreyle),
 * pool: arkadaşların gidebileceği uzmanlar (yalnız ana hizmet süresiyle).
 * Ana kişinin aralığı arkadaş aralığını kapsadığından aynı uzmanda arkadaşa kalan yer bir eksilir.
 * Grubun sığdığı uzmanlar arasından ana kişi için en az yüklü olan seçilir (tek kişilik akışla aynı tercih).
 */
export function partySlots(primary: PartyPrimary[], pool: PartyPoolMember[], partySize: number): Array<{ startAtMillis: number; staffId: string | null }> {
  const starts = new Set<number>();
  primary.forEach((item) => item.seats.forEach((seats, start) => { if (seats > 0) starts.add(start); }));
  const needed = Math.max(0, partySize - 1);
  const rows: Array<{ startAtMillis: number; staffId: string | null }> = [];
  for (const start of [...starts].sort((a, b) => a - b)) {
    let best: { staffId: string | null; load: number } | null = null;
    for (const item of primary) {
      if ((item.seats.get(start) ?? 0) < 1) continue;
      const room = pool.reduce((sum, member) => {
        const seats = member.seats.get(start) ?? 0;
        return sum + (member.staffId === item.staffId ? Math.max(0, seats - 1) : seats);
      }, 0);
      if (room < needed) continue;
      if (!best || item.load < best.load) best = { staffId: item.staffId, load: item.load };
    }
    if (best) rows.push({ startAtMillis: start, staffId: best.staffId });
  }
  return rows;
}
