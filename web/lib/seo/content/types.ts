/**
 * Türkçe SEO içerikleri (işletme çözüm sayfaları + rehber yazıları).
 * Bu sayfalar yalnız Türkçe yayınlanır: arama hacmi Türkçe sorgularda, metinler uzun ve
 * sözlüğe girmez. Diğer dillerde sayfa 404 döner, hreflang yalnız tr-TR yazılır.
 */
export type SeoBlock = {
  /** Bölüm başlığı (h2). */
  h: string;
  p?: string[];
  list?: string[];
  /** Numaralı adımlar. */
  steps?: string[];
};

export type SeoArticle = {
  /** Sayfanın yolu, ör. "/randevu-sistemi" ya da "/rehber/..." */
  path: string;
  kind: "cozum" | "rehber";
  audience: "isletme" | "musteri";
  /** Arama sonucu başlığı (sonuna " | SeninRandevun" eklenir). */
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  eyebrow: string;
  h1: string;
  lead: string;
  /** Kısa cevap kutusu: aramadaki "öne çıkan snippet" için sayfanın başında net bir cevap. */
  answer?: string;
  blocks: SeoBlock[];
  faq: { question: string; answer: string }[];
  /** İlgili sayfaların yolları (iç bağlantı). */
  related: string[];
  /** Yayın / son güncelleme tarihi (ISO, gün). */
  published: string;
  updated: string;
  /** Bağlantı kartlarında kullanılan kısa ad. */
  short: string;
};
