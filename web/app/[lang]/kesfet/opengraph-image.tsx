import { renderOgCard } from "@/lib/seo/og-card";
import { getTForParams } from "@/i18n/server";
import { LOCALES } from "@/i18n/config";

export const alt = "Yakındaki işletmeleri keşfet — SeninRandevun";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// Görsel isteğe bağlı değil: her dil için derlemede bir kez çizilir. İstek anında çizim (Satori/resvg +
// gömülü fotoğraf) örnek belleğini yüzlerce MB şişirip 512 MiB sınırını aşıyordu.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function Image({ params }: { params: Promise<{ lang?: string }> }) {
  const { t } = await getTForParams(params);
  return renderOgCard({ cta: t("Online randevu al"),
    eyebrow: t("Keşfet"),
    title: t("Yakınındaki işletmeleri keşfet"),
    subtitle: t("Şehir, kategori veya hizmet adıyla ara; puanları ve fiyatları karşılaştır."),
    chips: [t("Gerçek yorumlar"), t("Canlı müsaitlik")],
  });
}
