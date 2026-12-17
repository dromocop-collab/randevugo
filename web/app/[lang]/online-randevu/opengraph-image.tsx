import { localImageDataUrl } from "@/lib/seo/og-routes";
import { renderOgCard } from "@/lib/seo/og-card";
import { getTForParams } from "@/i18n/server";
import { LOCALES } from "@/i18n/config";

export const alt = "Online randevu al — SeninRandevun";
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
    eyebrow: t("Online randevu"),
    title: t("Uygun saati seç, randevunu saniyeler içinde al"),
    subtitle: t("Kuaförden veterinere yakınındaki işletmeler tek yerde."),
    chips: [t("Ücretsiz"), t("7/24")],
    image: await localImageDataUrl("/images/booking-flow-hero.png"),
  });
}
