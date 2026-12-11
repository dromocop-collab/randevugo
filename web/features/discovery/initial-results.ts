import { unstable_cache } from "next/cache";
import { searchBusinesses, type BusinessSearchResult } from "@/features/discovery/search-repository";
import { withTimeout } from "@/lib/with-timeout";

/**
 * /kesfet ilk sonuçları sunucuda (filtresiz varsayılan görünüm, istemcinin ilk sorgusunun aynısı).
 * Kartlar ve ilk kartın kapak görseli HTML'de gelir; istemci Firebase SDK'sı + sorgu bitmeden LCP
 * görselinin inmesi başlar (telefonda LCP'nin asıl gecikmesi buydu). İstemci yine kendi sorgusunu
 * yapar ve listeyi tazeler. Yalnız kartın kullandığı düz alanlar taşınır (Timestamp istemciye geçmez).
 */
function toPlainResult(business: BusinessSearchResult): BusinessSearchResult {
  const row = {
    id: business.id,
    slug: business.slug,
    name: business.name,
    category: business.category,
    city: business.city,
    district: business.district,
    rating: business.rating,
    reviewCount: business.reviewCount,
    isVerified: business.isVerified,
    coverUrl: business.coverUrl,
    logoUrl: business.logoUrl,
    geo: business.geo ? { lat: business.geo.lat, lng: business.geo.lng, precision: business.geo.precision } : undefined,
    allowCancellation: business.allowCancellation,
    allowReschedule: business.allowReschedule,
    matchedServiceName: business.matchedServiceName,
  };
  // JSON'a uygun hale getir: undefined alanlar düşer (önbellek ve RSC yükü küçük kalır).
  return JSON.parse(JSON.stringify(row)) as BusinessSearchResult;
}

const loadInitialResults = unstable_cache(
  async (): Promise<BusinessSearchResult[]> => {
    const rows = await withTimeout(searchBusinesses({ maxResults: 24 }), 8_000, "Keşfet ilk sonuçları"); // i18n-ignore — sunucu günlüğü
    return rows.map(toPlainResult);
  },
  ["kesfet-initial-results-v1"],
  { revalidate: 900, tags: ["seo-business-index"] },
);

/** Firestore'a ulaşılamazsa boş liste: sayfa eskisi gibi istemcide yükler. */
export async function getInitialDiscoveryResults(): Promise<BusinessSearchResult[]> {
  try {
    return await loadInitialResults();
  } catch {
    return [];
  }
}
