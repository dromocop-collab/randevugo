/** Keşfet adresindeki filtre/sıralama parametreleri (kesfet-client.tsx URL ↔ filtre eşlemesiyle aynı). */
export const DISCOVER_FILTER_PARAMS = ["q", "category", "city", "sort", "verified"] as const;

/** Filtreli adresle açılışta <html>'e konan işaret: sunucudaki filtresiz kartlar gizlenir, iskelet görünür. */
export const DISCOVER_FILTER_ATTR = "data-kesfet-filtre";

const FILTER_PATTERN = new RegExp(`[?&](${DISCOVER_FILTER_PARAMS.join("|")})=`);

export function hasDiscoverFilterParams(search: string): boolean {
  return FILTER_PATTERN.test(search);
}
