import type { Metadata } from "next";
import { LINKS } from "@/lib/constants";
import { fetchPublications, getScholarData, isPublished, isInPress, isUnderReview } from "@/lib/publications";
import CitationChart from "@/components/CitationChart";
import PublicationList from "@/components/PublicationList";
import { canonicalUrl, withOpenGraphDefaults, pageTitle, webPageSchema, scholarlyArticleListSchema, breadcrumbSchema, highlightVideoSchemas } from "@/lib/seo";
import { pairedAlternates, resolveLocale, type LocaleView } from "@/lib/locale-paths";
import T from "@/components/T";

export const metadata: Metadata = {
  title: "Publications",
  description:
    "Papers on urban expansion, heat, flood risk, urban scaling, and remote sensing, with live Google Scholar citation counts.",
  alternates: pairedAlternates("/publications"),
  openGraph: withOpenGraphDefaults({
    type: "website",
    title: pageTitle("Publications"),
    description:
      "Papers on urban expansion, heat, flood risk, urban scaling, and remote sensing, with live Google Scholar citation counts.",
    url: canonicalUrl("/publications"),
    images: [
      {
        url: "/og-default.jpg",
        width: 1200,
        height: 630,
        alt: "Kangning (Ken) Huang — NYU Shanghai",
      },
    ],
  }),
};

const EN_VIEW: LocaleView = {
  path: "/publications",
  schemaTitle: "Publications",
  breadcrumbName: "Publications",
  inLanguage: "en-US",
  description:
    "Full list of publications by Kangning (Ken) Huang, updated with citation metrics from Google Scholar.",
};

export default function PublicationsPage() {
  return <PublicationsScreen />;
}

export async function PublicationsScreen(view?: Partial<LocaleView>) {
  const locale = resolveLocale(view, EN_VIEW);
  const publications = await fetchPublications();
  const scholarData = getScholarData();
  const pageSchema = webPageSchema({
    path: locale.path,
    title: locale.schemaTitle,
    description: locale.description,
    inLanguage: locale.inLanguage,
  });

  const published = publications.filter(isPublished);
  const inPress = publications.filter(isInPress);
  const underReview = publications.filter(isUnderReview);
  const headlineCount = published.length + inPress.length;

  const breadcrumbs = breadcrumbSchema(
    [{ name: locale.breadcrumbName, path: locale.path }],
    locale.inLanguage.startsWith("zh") ? "首页" : "Home",
  );
  const videoSchemas = highlightVideoSchemas(publications);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(scholarlyArticleListSchema(publications)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      {videoSchemas.map((schema, i) => (
        <script
          key={`video-ld-${i}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <div className="mx-auto max-w-6xl px-6 py-12 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl text-ink">
            <T en="Publications" zh="论文" />
          </h1>
          <p className="mt-2 text-ink-muted">
            <T
              en={`${headlineCount} publications`}
              zh={`${headlineCount} 篇论文`}
            />
            {underReview.length > 0 && (
              <span className="ml-2 text-sm text-ink-faint">
                <T
                  en={`· ${underReview.length} under review`}
                  zh={`· ${underReview.length} 篇审稿中`}
                />
              </span>
            )}
          </p>
        </div>
        <a
          href={LINKS.googleScholar}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center rounded-full border border-rule px-4 py-2 text-sm font-medium text-ink-muted transition-all hover:border-ember hover:text-ember"
        >
          <T en="View on Google Scholar" zh="查看谷歌学术" /> &#8599;
        </a>
      </div>

      <p className="mt-5 max-w-3xl text-[15px] leading-[1.75] text-ink-muted">
        <T
          en={
            <>
              Kangning (Ken) Huang is an Assistant Professor of Environmental Studies at NYU Shanghai. He studies how urban size and form affect heat, flood risk, and material use. In{" "}
              <a href="https://doi.org/10.1038/s44284-026-00532-x" className="link-underline font-medium text-ember">Nested economies of scale in global city mass</a>{" "}
              (Huang and Lu, Nature Cities, 2026), doubling a city&apos;s population is associated with only about 87% more built mass. At the neighborhood scale, doubling population density increases built mass by only about 68%.
            </>
          }
          zh={
            <>
              黄康宁（Ken）是上海纽约大学环境研究助理教授。他研究城市规模与形态如何影响高温、洪水风险和材料消耗。在 Huang 与 Lu 发表于 Nature Cities（2026）的论文{" "}
              <a href="https://doi.org/10.1038/s44284-026-00532-x" className="link-underline font-medium text-ember">Nested economies of scale in global city mass</a>{" "}
              中，城市人口翻倍，建成质量仅增加约 87%；在街区尺度上，人口密度翻倍，建成质量仅增加约 68%。
            </>
          }
        />
      </p>

      {/* Citation metrics chart */}
      <div className="mt-8">
        <CitationChart
          citedByYears={scholarData.citedByYears}
          totalCitations={scholarData.totalCitations}
          hIndex={scholarData.hIndex}
          i10Index={scholarData.i10Index}
        />
      </div>

      <PublicationList
        published={published}
        inPress={inPress}
        underReview={underReview}
      />
      </div>
    </>
  );
}
