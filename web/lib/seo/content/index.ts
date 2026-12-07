import { COZUMLER } from "./cozumler.ts";
import { REHBER } from "./rehber.ts";
import type { SeoArticle } from "./types.ts";

export type { SeoArticle, SeoBlock } from "./types.ts";
export { COZUMLER, REHBER };

export const SEO_ARTICLES: SeoArticle[] = [...COZUMLER, ...REHBER];

const BY_PATH = new Map(SEO_ARTICLES.map((item) => [item.path, item]));

export function seoArticle(path: string): SeoArticle | undefined {
  return BY_PATH.get(path);
}

/** Rehber yazısının adres parçası: "/rehber/x" → "x". */
export function rehberSlug(article: SeoArticle): string {
  return article.path.replace(/^\/rehber\//, "");
}

/** İlgili sayfa bağlantısının görünen adı: içerik sayfasıysa kısa adı, değilse bilinen sabit sayfa adı. */
const STATIC_LABELS: Record<string, string> = {
  "/fiyatlar": "Fiyatlar ve paketler",
  "/kesfet": "İşletmeleri keşfet",
  "/online-randevu": "Online randevu al",
  "/kuafor-randevu": "Kuaför randevusu al",
  "/berber-randevu": "Berber randevusu al",
  "/guzellik-merkezi-randevu": "Güzellik merkezi randevusu al",
  "/spor-randevu": "Spor ve PT randevusu al",
  "/mobil-uygulama": "Mobil uygulama",
  "/ozellikler": "Tüm özellikler",
  "/isletmeler": "İşletmeler için",
};

export function relatedLabel(path: string): string {
  return BY_PATH.get(path)?.short ?? STATIC_LABELS[path] ?? path;
}
