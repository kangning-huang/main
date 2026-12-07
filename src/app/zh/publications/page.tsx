import { zhSectionMetadata } from "@/lib/locale-paths";
import { PublicationsScreen } from "../../publications/page";

const DESCRIPTION =
  "黄康宁是上海纽约大学环境研究助理教授，研究城市规模与形态如何影响高温、洪水风险和材料消耗。论文列表的引用次数来自谷歌学术。";

export const metadata = zhSectionMetadata({
  enPath: "/publications",
  title: "论文",
  description: DESCRIPTION,
});

export default function ZhPublicationsPage() {
  return (
    <PublicationsScreen
      path="/zh/publications"
      schemaTitle="论文"
      breadcrumbName="论文"
      inLanguage="zh-Hans"
      description={DESCRIPTION}
    />
  );
}
