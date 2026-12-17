import { categoryLandingOg } from "@/lib/seo/og-routes";
import { getTForParams } from "@/i18n/server";
import { LOCALES } from "@/i18n/config";

export const alt = "Güzellik merkezi randevusu — SeninRandevun";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// Görsel isteğe bağlı değil: her dil için derlemede bir kez çizilir. İstek anında çizim (Satori/resvg +
// gömülü fotoğraf) örnek belleğini yüzlerce MB şişirip 512 MiB sınırını aşıyordu.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function Image({ params }: { params: Promise<{ lang?: string }> }) {
  return categoryLandingOg(await getTForParams(params), "guzellik");
}
