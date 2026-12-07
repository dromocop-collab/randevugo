import { ArticlePage, articleMetadata } from "@/components/seo/article-page";

const PATH = "/ucretsiz-randevu-sistemi";

export const generateMetadata = () => articleMetadata(PATH);

export default function Page() {
  return <ArticlePage path={PATH} />;
}
