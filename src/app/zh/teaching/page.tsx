import { zhSectionMetadata } from "@/lib/locale-paths";
import { TeachingScreen } from "../../teaching/page";

const DESCRIPTION =
  "我在上海纽约大学教授三门环境研究课程，分别从环境思想、系统科学和城市环境问题三个角度展开。学生通过辩论理解不同的环境观点，学习系统科学方法，并分析城市面临的环境挑战与机遇。";

export const metadata = zhSectionMetadata({
  enPath: "/teaching",
  title: "教学",
  description: DESCRIPTION,
});

export default function ZhTeachingPage() {
  return (
    <TeachingScreen
      path="/zh/teaching"
      schemaTitle="教学"
      breadcrumbName="教学"
      inLanguage="zh-Hans"
      description={DESCRIPTION}
    />
  );
}
