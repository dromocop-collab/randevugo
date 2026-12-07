import { ArticlePage, articleMetadata } from "@/components/seo/article-page";

const PATH = "/berber-randevu-programi";

export const generateMetadata = () => articleMetadata(PATH);

export default function Page() {
  return <ArticlePage path={PATH} />;
}
