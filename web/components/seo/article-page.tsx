import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/i18n/link";
import { ArrowRight, CalendarCheck2, Check, ChevronRight, Clock3, CreditCard, Search, ShieldCheck } from "lucide-react";
import { MarketingPage } from "@/components/marketing/marketing-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getLocale } from "@/i18n/server";
import { createPublicMetadata, robotsFor } from "@/lib/seo/metadata";
import { ORGANIZATION_ID, breadcrumbJsonLd, faqJsonLd, graph, webPageJsonLd, type Crumb } from "@/lib/seo/schema";
import { absoluteUrl } from "@/lib/seo/site";
import { relatedLabel, seoArticle, type SeoArticle } from "@/lib/seo/content";
import styles from "./article-page.module.css";

/*
 * Türkçe SEO içerik sayfaları (işletme çözümleri + rehber). Metinler lib/seo/content'te;
 * yalnız Türkçe yayınlanır (diğer dillerde 404), hreflang yalnız tr-TR.
 */

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
function trDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
}

/** h2 başlığından sayfa içi bağlantı kimliği. */
function anchor(text: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", İ: "i" };
  return text.toLocaleLowerCase("tr").replace(/[çğıöşüİ]/g, (c) => map[c] ?? c).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

function requireArticle(path: string): SeoArticle {
  const article = seoArticle(path);
  if (!article) notFound();
  return article;
}

export async function articleMetadata(path: string): Promise<Metadata> {
  const article = requireArticle(path);
  const locale = await getLocale();
  if (locale !== DEFAULT_LOCALE) return { robots: robotsFor(false) };
  const meta = createPublicMetadata({
    title: article.metaTitle,
    description: article.metaDescription,
    pathname: article.path,
    keywords: article.keywords,
    type: article.kind === "rehber" ? "article" : "website",
    locale,
  });
  const url = absoluteUrl(article.path);
  return { ...meta, alternates: { canonical: url, languages: { "tr-TR": url, "x-default": url } } };
}

function crumbsFor(article: SeoArticle): Crumb[] {
  const crumbs: Crumb[] = [{ name: "Ana Sayfa", path: "/" }];
  if (article.kind === "rehber") crumbs.push({ name: "Rehber", path: "/rehber" });
  else crumbs.push({ name: "İşletmeler için", path: "/isletmeler" });
  crumbs.push({ name: article.short, path: article.path });
  return crumbs;
}

function articleJsonLd(article: SeoArticle) {
  const url = absoluteUrl(article.path);
  const crumbs = crumbsFor(article);
  const base = [
    webPageJsonLd({ path: article.path, name: article.h1, description: article.metaDescription, breadcrumbId: `${url}#breadcrumb`, mainEntityId: article.kind === "rehber" ? `${url}#article` : undefined }),
    breadcrumbJsonLd(crumbs, `${url}#breadcrumb`),
    faqJsonLd(article.faq, `${url}#faq`),
  ];
  if (article.kind === "rehber") {
    base.push({
      "@type": "Article",
      "@id": `${url}#article`,
      headline: article.h1,
      description: article.metaDescription,
      inLanguage: "tr-TR",
      datePublished: article.published,
      dateModified: article.updated,
      mainEntityOfPage: { "@id": `${url}#webpage` },
      author: { "@id": ORGANIZATION_ID },
      publisher: { "@id": ORGANIZATION_ID },
      image: absoluteUrl("/og-v2.png"),
    });
  } else {
    base.push({
      "@type": "SoftwareApplication",
      "@id": `${url}#software`,
      name: "SeninRandevun",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, iOS, Android",
      description: article.metaDescription,
      url,
      publisher: { "@id": ORGANIZATION_ID },
      offers: { "@type": "Offer", price: "0", priceCurrency: "TRY", description: "30 gün ücretsiz deneme, kredi kartı gerekmez" },
    });
  }
  return graph(...base);
}

export async function ArticlePage({ path }: { path: string }) {
  const article = requireArticle(path);
  if ((await getLocale()) !== DEFAULT_LOCALE) notFound();
  const crumbs = crumbsFor(article);
  const business = article.audience === "isletme";
  const toc = article.blocks.length >= 3 ? article.blocks.map((block) => ({ id: anchor(block.h), h: block.h })) : [];

  return (
    <MarketingPage>
      <main className={styles.page}>
        <JsonLd data={articleJsonLd(article)} />
        <header className={styles.hero}>
          <div className={styles.wrap}>
            <nav aria-label="Sayfa yolu" className={styles.crumbs}>
              <ol>
                {crumbs.map((crumb, index) => (
                  <li key={crumb.path}>
                    {index < crumbs.length - 1 ? <><Link href={crumb.path}>{crumb.name}</Link><ChevronRight size={13} aria-hidden="true" /></> : <span aria-current="page">{crumb.name}</span>}
                  </li>
                ))}
              </ol>
            </nav>
            <span className={styles.eyebrow}>{article.eyebrow}</span>
            <h1>{article.h1}</h1>
            <p className={styles.lead}>{article.lead}</p>
            <div className={styles.actions}>
              {business ? (
                <>
                  <Link href="/isletmeler/kayit" className={styles.primary}>30 gün ücretsiz başla <ArrowRight size={16} /></Link>
                  <Link href="/fiyatlar" className={styles.secondary}>Fiyatları gör</Link>
                </>
              ) : (
                <>
                  <Link href="/kesfet" className={styles.primary}><Search size={16} /> İşletmeleri keşfet</Link>
                  <Link href="/online-randevu" className={styles.secondary}>Online randevu</Link>
                </>
              )}
            </div>
            {business ? (
              <ul className={styles.trust}>
                <li><CreditCard size={14} aria-hidden="true" /> Kredi kartı gerekmez</li>
                <li><Clock3 size={14} aria-hidden="true" /> Birkaç dakikada kurulum</li>
                <li><ShieldCheck size={14} aria-hidden="true" /> KVKK uyumlu bulut</li>
              </ul>
            ) : null}
          </div>
        </header>

        <div className={styles.wrap}>
          <div className={styles.layout}>
            <article className={styles.body}>
              {article.answer ? (
                <aside className={styles.answer} aria-label="Kısa cevap">
                  <b>Kısa cevap</b>
                  <p>{article.answer}</p>
                </aside>
              ) : null}

              {toc.length ? (
                <nav className={styles.toc} aria-label="İçindekiler">
                  <b>İçindekiler</b>
                  <ol>{toc.map((item) => <li key={item.id}><a href={`#${item.id}`}>{item.h}</a></li>)}</ol>
                </nav>
              ) : null}

              {article.blocks.map((block) => (
                <section key={block.h} id={anchor(block.h)} className={styles.block}>
                  <h2>{block.h}</h2>
                  {block.p?.map((text) => <p key={text}>{text}</p>)}
                  {block.list ? <ul className={styles.list}>{block.list.map((item) => <li key={item}><Check size={16} aria-hidden="true" /><span>{item}</span></li>)}</ul> : null}
                  {block.steps ? <ol className={styles.steps}>{block.steps.map((item) => <li key={item}><span>{item}</span></li>)}</ol> : null}
                </section>
              ))}

              {article.faq.length ? (
                <section className={styles.block} id="sss">
                  <h2>Sık sorulan sorular</h2>
                  <div className={styles.faq}>
                    {article.faq.map((item) => (
                      <details key={item.question}>
                        <summary>{item.question}</summary>
                        <p>{item.answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              ) : null}

              <p className={styles.updated}>Son güncelleme: <time dateTime={article.updated}>{trDate(article.updated)}</time></p>
            </article>

            <aside className={styles.side}>
              <div className={styles.sideCard}>
                <CalendarCheck2 size={22} aria-hidden="true" />
                {business ? (
                  <>
                    <b>İşletmenizi bugün online randevuya açın</b>
                    <p>30 gün ücretsiz, kart yok, tüm özellikler açık.</p>
                    <Link href="/isletmeler/kayit" className={styles.primary}>Ücretsiz başla <ArrowRight size={15} /></Link>
                  </>
                ) : (
                  <>
                    <b>Yakınındaki işletmeden randevu al</b>
                    <p>Boş saatleri gör, saniyeler içinde randevunu oluştur.</p>
                    <Link href="/kesfet" className={styles.primary}>Keşfet <ArrowRight size={15} /></Link>
                  </>
                )}
              </div>
              {article.related.length ? (
                <nav className={styles.related} aria-label="İlgili sayfalar">
                  <b>İlgili sayfalar</b>
                  <ul>{article.related.map((href) => <li key={href}><Link href={href}>{relatedLabel(href)} <ArrowRight size={13} aria-hidden="true" /></Link></li>)}</ul>
                </nav>
              ) : null}
            </aside>
          </div>
        </div>
      </main>
    </MarketingPage>
  );
}
