import { zhSectionMetadata } from "@/lib/locale-paths";
import { LabScreen } from "../../lab/page";

const DESCRIPTION =
  "城市是复杂的社会—生态系统，受到人类活动与自然环境相互作用的影响。上海纽约大学 CLimate and Urban Environments（CLUEs）实验室研究这些相互作用。我们结合卫星数据、气候模型和因果推断，分析全球数千座城市，研究建成环境的总量、高度与空间布局如何影响人口热暴露、洪水风险和材料消耗。";

export const metadata = zhSectionMetadata({
  enPath: "/lab",
  title: "实验室",
  description: DESCRIPTION,
});

export default function ZhLabPage() {
  return (
    <LabScreen
      path="/zh/lab"
      schemaTitle="实验室"
      breadcrumbName="实验室"
      inLanguage="zh-Hans"
      description={DESCRIPTION}
    />
  );
}
