import type { Metadata } from "next";
import { canonicalUrl, withOpenGraphDefaults, pageTitle, webPageSchema, breadcrumbSchema } from "@/lib/seo";
import { pairedAlternates, resolveLocale, type LocaleView } from "@/lib/locale-paths";
import T from "@/components/T";
import { isSample } from "@/lib/influence";
import { ReachLensProvider, ReachLensChip } from "@/components/reach/ReachLens";
import FieldShelf from "@/components/reach/FieldShelf";
import AdaptiveTopics from "@/components/reach/AdaptiveTopics";
import WhoUses from "@/components/reach/WhoUses";
import WhereMap from "@/components/reach/WhereMap";
import StandingOnIt from "@/components/reach/StandingOnIt";
import Growth from "@/components/reach/Growth";
import ReachMethod from "@/components/reach/ReachMethod";
import WebsiteReadership from "@/components/reach/WebsiteReadership";

const DESCRIPTION =
  "Research citing Kangning Huang's papers (OpenAlex, self-citations removed): one square per citing work, more-cited work toward the centre.";

export const metadata: Metadata = {
  title: "Reach",
  description: DESCRIPTION,
  alternates: pairedAlternates("/reach"),
  openGraph: withOpenGraphDefaults({
    type: "website",
    title: pageTitle("Reach"),
    description: DESCRIPTION,
    url: canonicalUrl("/reach"),
    images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: "Kangning (Ken) Huang — NYU Shanghai" }],
  }),
};

const LATER = [
  { id: "where", en: "Where", zh: "在哪里", Component: WhereMap },
  { id: "topics", en: "Topics", zh: "主题", Component: AdaptiveTopics },
  { id: "who", en: "Who uses it", zh: "谁在用", Component: WhoUses },
  { id: "standing-on-it", en: "Highly cited citing works", zh: "高被引施引文献", Component: StandingOnIt },
  { id: "growth", en: "Growth", zh: "引用增长", Component: Growth },
];

const EN_VIEW: LocaleView = {
  path: "/reach",
  schemaTitle: "Reach",
  breadcrumbName: "Reach",
  inLanguage: "en-US",
  description: DESCRIPTION,
};

export default function ReachPage() {
  return <ReachScreen />;
}

export function ReachScreen(view?: Partial<LocaleView>) {
  const locale = resolveLocale(view, EN_VIEW);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema({ path: locale.path, title: locale.schemaTitle, description: locale.description, inLanguage: locale.inLanguage })) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema([{ name: locale.breadcrumbName, path: locale.path }], locale.inLanguage.startsWith("zh") ? "首页" : "Home")) }} />

      {isSample && (
        <div role="alert" className="border-b border-ember bg-ember-light px-6 py-3 text-center text-sm font-medium text-ember-dark">
          <T en="SAMPLE DATA" zh="示例数据" />
        </div>
      )}
      <ReachLensProvider>
        <section className="pt-10 pb-6 md:pt-14">
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <h1 className="font-display text-4xl text-ink md:text-5xl">
              <T en="Who cites my research" zh="谁在引用我的研究" />
            </h1>
            <ReachLensChip />
          </div>
        </section>

        <section id="field-shelf" aria-labelledby="field-shelf-heading" className="scroll-mt-20 border-t border-rule-faint py-10 md:py-12">
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <FieldShelf />
          </div>
        </section>

        {LATER.map(({ id, en, zh, Component }, i) => (
          <section key={id} id={id} aria-labelledby={`${id}-heading`} className={`scroll-mt-20 border-t border-rule-faint py-14 ${i % 2 === 1 ? "bg-paper-warm/50" : ""}`}>
            <div className="mx-auto max-w-6xl px-6 lg:px-8">
              <h2 id={`${id}-heading`} className="mb-6 font-display text-3xl text-ink">
                <T en={en} zh={zh} />
              </h2>
              <Component />
            </div>
          </section>
        ))}

        <ReachMethod />
      </ReachLensProvider>
      <WebsiteReadership />
    </>
  );
}
