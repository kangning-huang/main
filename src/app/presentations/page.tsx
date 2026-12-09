import type { Metadata } from "next";
import {
  canonicalUrl,
  withOpenGraphDefaults,
  pageTitle,
  webPageSchema,
  breadcrumbSchema,
} from "@/lib/seo";
import {
  formatPresentationDate,
  presentationPath,
  presentationsNewestFirst,
} from "@/lib/presentations";
import T from "@/components/T";

const DESCRIPTION = "Presentation slides by Kangning (Ken) Huang.";

export const metadata: Metadata = {
  title: "Presentations",
  description: DESCRIPTION,
  alternates: {
    canonical: canonicalUrl("/presentations"),
  },
  openGraph: withOpenGraphDefaults({
    type: "website",
    title: pageTitle("Presentations"),
    description: DESCRIPTION,
    url: canonicalUrl("/presentations"),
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

export default function PresentationsPage() {
  const talks = presentationsNewestFirst();
  const pageSchema = webPageSchema({
    path: "/presentations",
    title: "Presentations",
    description: DESCRIPTION,
  });
  const breadcrumbs = breadcrumbSchema([
    { name: "Presentations", path: "/presentations" },
  ]);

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
            <T en="Presentations" zh="报告" />
          </h1>
          <p className="mt-5 max-w-3xl text-[15px] leading-[1.75] text-ink-muted animate-fade-up delay-1">
            <T
              en="Slides from talks. New decks are listed here."
              zh="这里列出报告幻灯片。之后的新幻灯片也会加在这里。"
            />
          </p>

          <ul className="mt-10 space-y-4 animate-fade-up delay-2">
            {talks.map((talk) => {
              const date = formatPresentationDate(talk.date);
              const href = presentationPath(talk.slug);
              return (
                <li key={talk.slug}>
                  <a
                    href={href}
                    className="card-hover group block rounded-xl border border-rule bg-paper p-6 md:p-7"
                  >
                    <p className="text-xs font-medium text-ink-faint">
                      <time dateTime={talk.date}>
                        <T en={date.en} zh={date.zh} />
                      </time>
                      <span className="mx-2">·</span>
                      <span>{talk.venue}</span>
                    </p>
                    <h2 className="mt-2 font-display text-2xl leading-snug text-ink transition-colors group-hover:text-ember">
                      {talk.title}
                    </h2>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
