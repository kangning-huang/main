import type { Metadata } from "next";
import { canonicalUrl, withOpenGraphDefaults, pageTitle, webPageSchema, breadcrumbSchema } from "@/lib/seo";
import { pairedAlternates, resolveLocale, type LocaleView } from "@/lib/locale-paths";
import { NEWS, formatNewsDate } from "@/lib/news";
import T from "@/components/T";

const DESCRIPTION =
  "News from Kangning (Ken) Huang and the CLUEs Lab at NYU Shanghai: awards, students, grants, talks, and papers.";

export const metadata: Metadata = {
  title: "News",
  description: DESCRIPTION,
  alternates: pairedAlternates("/news"),
  openGraph: withOpenGraphDefaults({
    type: "website",
    title: pageTitle("News"),
    description: DESCRIPTION,
    url: canonicalUrl("/news"),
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
  path: "/news",
  schemaTitle: "News",
  breadcrumbName: "News",
  inLanguage: "en-US",
  description: DESCRIPTION,
};

export default function NewsPage() {
  return <NewsScreen />;
}

export function NewsScreen(view?: Partial<LocaleView>) {
  const locale = resolveLocale(view, EN_VIEW);
  const pageSchema = webPageSchema({
    path: locale.path,
    title: locale.schemaTitle,
    description: locale.description,
    inLanguage: locale.inLanguage,
  });

  const breadcrumbs = breadcrumbSchema(
    [{ name: locale.breadcrumbName, path: locale.path }],
    locale.inLanguage.startsWith("zh") ? "首页" : "Home",
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-3xl px-6 lg:px-8">
          <h1 className="section-heading animate-fade-up">
            <T en="News" zh="动态" />
          </h1>
          <ol className="mt-10 border-l border-rule animate-fade-up delay-1">
            {NEWS.map((item) => {
              const href = item.href;
              const external = Boolean(href?.startsWith("http"));
              const date = formatNewsDate(item.date);
              return (
                <li key={`${item.date}-${item.en}`} className="relative pb-8 pl-6 last:pb-0">
                  <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-paper bg-ember" />
                  <time
                    dateTime={item.date}
                    className="text-xs font-medium uppercase tracking-wider text-ink-faint"
                  >
                    <T en={date.en} zh={date.zh} />
                  </time>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink">
                    {href ? (
                      <a
                        href={href}
                        {...(external
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        className="transition-colors hover:text-ember"
                      >
                        <T en={item.en} zh={item.zh} />
                        {external && (
                          <span className="ml-1 text-[10px] text-ink-faint">&#8599;</span>
                        )}
                      </a>
                    ) : (
                      <T en={item.en} zh={item.zh} />
                    )}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}
