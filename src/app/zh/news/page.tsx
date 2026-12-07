import { zhSectionMetadata } from "@/lib/locale-paths";
import { NewsScreen } from "../../news/page";

const DESCRIPTION =
  "黄康宁与上海纽约大学 CLUEs 实验室的动态：奖项、学生、基金、讲座和论文。";

export const metadata = zhSectionMetadata({
  enPath: "/news",
  title: "动态",
  description: DESCRIPTION,
});

export default function ZhNewsPage() {
  return (
    <NewsScreen
      path="/zh/news"
      schemaTitle="动态"
      breadcrumbName="动态"
      inLanguage="zh-Hans"
      description={DESCRIPTION}
    />
  );
}
