import { ArticlePage, articleMetadata } from "@/components/seo/article-page";

const PATH = "/pilates-randevu-sistemi";

export const generateMetadata = () => articleMetadata(PATH);

export default function Page() {
  return <ArticlePage path={PATH} />;
}
