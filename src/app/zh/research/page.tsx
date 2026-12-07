import { zhSectionMetadata } from "@/lib/locale-paths";
import { ResearchScreen } from "../../research/page";

const DESCRIPTION =
  "城市是复杂的社会—生态系统。人的活动、建筑和自然环境相互影响。在 CLimate and Urban Environments（CLUEs）实验室，我们围绕四个相互关联的研究主题，研究城市规模与形态如何影响气候风险和资源消耗。";

export const metadata = zhSectionMetadata({
  enPath: "/research",
  title: "研究",
  description: DESCRIPTION,
});

export default function ZhResearchPage() {
  return (
    <ResearchScreen
      path="/zh/research"
      schemaTitle="研究"
      breadcrumbName="研究"
      inLanguage="zh-Hans"
      description={DESCRIPTION}
    />
  );
}
