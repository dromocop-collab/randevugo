import { ArticlePage, articleMetadata } from "@/components/seo/article-page";

const PATH = "/guzellik-merkezi-randevu-programi";

export const generateMetadata = () => articleMetadata(PATH);

export default function Page() {
  return <ArticlePage path={PATH} />;
}
