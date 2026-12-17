import { renderOgCard } from "@/lib/seo/og-card";
import { getTForParams } from "@/i18n/server";
import { LOCALES } from "@/i18n/config";

export const alt = "Tüm kategoriler — SeninRandevun";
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
    eyebrow: t("Tüm kategoriler"),
    title: t("Ne için randevu almak istersin?"),
    subtitle: t("Kuaför, berber, güzellik, spa, sağlık, spor, veteriner ve daha fazlası."),
    chips: [t("Gerçek yorumlar"), t("Ücretsiz")],
  });
}
