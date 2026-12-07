import { ArticlePage, articleMetadata } from "@/components/seo/article-page";

const PATH = "/sms-randevu-hatirlatma";

export const generateMetadata = () => articleMetadata(PATH);

export default function Page() {
  return <ArticlePage path={PATH} />;
}
