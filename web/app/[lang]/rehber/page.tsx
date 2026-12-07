import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/i18n/link";
import { MarketingPage } from "@/components/marketing/marketing-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getLocale } from "@/i18n/server";
import { createPublicMetadata, robotsFor } from "@/lib/seo/metadata";
import { breadcrumbJsonLd, graph, itemListJsonLd, webPageJsonLd } from "@/lib/seo/schema";
import { absoluteUrl } from "@/lib/seo/site";
import { COZUMLER, REHBER, type SeoArticle } from "@/lib/seo/content";
import styles from "@/components/seo/article-page.module.css";

const PATH = "/rehber";
const TITLE = "Randevu Rehberi – İşletmeler ve Müşteriler İçin";
const DESCRIPTION = "Online randevu sistemi, randevu programı, gelmeyen müşteri, Instagram randevu linki ve online randevu almak üzerine pratik rehberler.";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  if (locale !== DEFAULT_LOCALE) return { robots: robotsFor(false) };
  const url = absoluteUrl(PATH);
  return { ...createPublicMetadata({ title: TITLE, description: DESCRIPTION, pathname: PATH, locale }), alternates: { canonical: url, languages: { "tr-TR": url, "x-default": url } } };
}

function Cards({ items }: { items: SeoArticle[] }) {
  return (
    <div className={styles.cards}>
      {items.map((item) => (
        <Link key={item.path} href={item.path} className={styles.card}>
          <small>{item.eyebrow}</small>
          <b>{item.short}</b>
          <p>{item.metaDescription}</p>
        </Link>
      ))}
    </div>
  );
}

export default async function RehberIndexPage() {
  if ((await getLocale()) !== DEFAULT_LOCALE) notFound();
  const url = absoluteUrl(PATH);
  const all = [...REHBER, ...COZUMLER];
  const jsonLd = graph(
    webPageJsonLd({ path: PATH, name: TITLE, description: DESCRIPTION, type: "CollectionPage", breadcrumbId: `${url}#breadcrumb` }),
    breadcrumbJsonLd([{ name: "Ana Sayfa", path: "/" }, { name: "Rehber", path: PATH }], `${url}#breadcrumb`),
    itemListJsonLd(all.map((item) => ({ name: item.h1, path: item.path })), { id: `${url}#list`, name: "Randevu rehberleri" }),
  );
  return (
    <MarketingPage>
      <main className={styles.page}>
        <JsonLd data={jsonLd} />
        <header className={styles.hero}>
          <div className={styles.wrap}>
            <span className={styles.eyebrow}>Rehber</span>
            <h1>Randevu rehberi</h1>
            <p className={styles.lead}>{DESCRIPTION}</p>
          </div>
        </header>
        <div className={styles.wrap}>
          <h2 className={styles.sectionTitle}>Rehber yazıları</h2>
          <Cards items={REHBER} />
          <h2 className={styles.sectionTitle}>İşletmeler için randevu sistemi</h2>
          <Cards items={COZUMLER} />
        </div>
      </main>
    </MarketingPage>
  );
}
