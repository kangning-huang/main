import { zhSectionMetadata } from "@/lib/locale-paths";
import { ProjectsScreen } from "../../projects/page";

const DESCRIPTION =
  "我把研究结果做成地图和交互工具，方便读者查看和分析。";

export const metadata = zhSectionMetadata({
  enPath: "/projects",
  title: "研究项目",
  description: DESCRIPTION,
});

export default function ZhProjectsPage() {
  return (
    <ProjectsScreen
      path="/zh/projects"
      schemaTitle="研究项目"
      breadcrumbName="研究项目"
      inLanguage="zh-Hans"
      description={DESCRIPTION}
    />
  );
}
