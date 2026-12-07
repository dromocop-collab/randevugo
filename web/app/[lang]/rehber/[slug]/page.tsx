import { ArticlePage, articleMetadata } from "@/components/seo/article-page";
import { REHBER, rehberSlug } from "@/lib/seo/content";

type Props = { params: Promise<{ slug: string }> };

// [lang] düzeninde dynamicParams=false: yalnız burada üretilen yazılar açılır, diğerleri 404.
export function generateStaticParams() {
  return REHBER.map((article) => ({ slug: rehberSlug(article) }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return articleMetadata(`/rehber/${slug}`);
}

export default async function RehberPage({ params }: Props) {
  const { slug } = await params;
  return <ArticlePage path={`/rehber/${slug}`} />;
}
