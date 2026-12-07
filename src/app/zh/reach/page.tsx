import { zhSectionMetadata } from "@/lib/locale-paths";
import { ReachScreen } from "../../reach/page";

const DESCRIPTION =
  "引用黄康宁论文的研究，数据来自 OpenAlex，已剔除自引。每个方块是一篇施引文献，被引次数越多，方块越靠近中心。";

export const metadata = zhSectionMetadata({
  enPath: "/reach",
  title: "学术影响",
  description: DESCRIPTION,
});

export default function ZhReachPage() {
  return (
    <ReachScreen
      path="/zh/reach"
      schemaTitle="学术影响"
      breadcrumbName="学术影响"
      inLanguage="zh-Hans"
      description={DESCRIPTION}
    />
  );
}
