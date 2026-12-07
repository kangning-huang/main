import type { Metadata } from "next";
import { LINKS, SITE, COAUTHOR_LINKS } from "@/lib/constants";
import type { Publication } from "@/lib/constants";
import {
  isInPress,
  isUnderReview,
} from "@/lib/publications";

const FALLBACK_SITE_URL = "https://kangning-huang.com";

export const OG_IMAGE_PATH = "/og-default.jpg";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? FALLBACK_SITE_URL).replace(/\/$/, "");
}

export function canonicalUrl(path = "/"): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalizedPath}`;
}

/**
 * Canonical URL for an HTML route, in exactly the form Next.js emits for
 * `<link rel="canonical">` / og:url. Next.js normalizes the site root to the
 * bare origin (no trailing slash), so the sitemap and page metadata both use
 * this helper to keep the home URL byte-identical everywhere.
 */
export function canonicalPageUrl(path = "/"): string {
  const url = canonicalUrl(path);
  return path === "/" || path === "" ? getSiteUrl() : url;
}

/** Absolute URL for a site-hosted asset (e.g. "/videos/foo.mp4"). */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return canonicalUrl(path);
}

/* ── Open Graph defaults ──────────────────────────────────────────────
 * Next.js metadata merging is shallow: a page-level `openGraph` object
 * fully replaces the root layout's `openGraph`, so site-wide fields such
 * as og:site_name and og:locale were silently dropped on every page.
 * Every page should wrap its openGraph in `withOpenGraphDefaults()`.
 */
export const OG_LOCALE = "en_US";

export const OPEN_GRAPH_DEFAULTS = {
  siteName: SITE.name,
  locale: OG_LOCALE,
} as const;

type OpenGraph = NonNullable<Metadata["openGraph"]>;

export function withOpenGraphDefaults<T extends OpenGraph>(openGraph: T): T {
  return { ...OPEN_GRAPH_DEFAULTS, ...openGraph };
}

/** Matches the root layout's `<title>` template: "%s | Kangning (Ken) Huang". */
export function pageTitle(title: string): string {
  return `${title} | ${SITE.name}`;
}

export function personSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${canonicalUrl("/")}#person`,
    name: SITE.name,
    givenName: "Kangning",
    familyName: "Huang",
    additionalName: "Ken",
    description:
      "Assistant Professor of Environmental Studies at NYU Shanghai researching urbanization, climate change, urban heat islands, and environmental hazards.",
    jobTitle: SITE.title,
    worksFor: {
      "@type": "CollegeOrUniversity",
      name: "NYU Shanghai",
      url: "https://shanghai.nyu.edu",
      parentOrganization: {
        "@type": "CollegeOrUniversity",
        name: "New York University",
        url: "https://www.nyu.edu",
      },
    },
    alumniOf: [
      {
        "@type": "CollegeOrUniversity",
        name: "Yale University",
        url: "https://www.yale.edu",
        department: {
          "@type": "Organization",
          name: "Yale School of the Environment",
        },
      },
    ],
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      credentialCategory: "PhD",
      recognizedBy: {
        "@type": "CollegeOrUniversity",
        name: "Yale University",
      },
    },
    knowsAbout: [
      "Urban Heat Islands",
      "Urban Expansion Modeling",
      "Climate Adaptation",
      "Remote Sensing",
      "GIScience",
      "Urban Scaling Laws",
      "Environmental Hazards",
      "Urbanization and Climate Change",
    ],
    email: `mailto:${SITE.email}`,
    image: `${getSiteUrl()}${OG_IMAGE_PATH}`,
    sameAs: [
      LINKS.googleScholar,
      LINKS.github,
      LINKS.twitter,
      LINKS.substack,
      LINKS.nyuFaculty,
      LINKS.orcid,
    ],
    url: canonicalUrl("/"),
  };
}

export function faqSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "What does Kangning Huang research?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Kangning (Ken) Huang researches how urbanization and climate change together affect vulnerability to environmental hazards. His work spans urban expansion modeling, urban heat island dynamics, climate adaptation trade-offs, and urban scaling laws. He develops global-scale urbanization scenarios to explore possible urban climate futures.",
        },
      },
      {
        "@type": "Question",
        name: "Where does Kangning Huang work?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Kangning Huang is an Assistant Professor of Environmental Studies at NYU Shanghai, where he leads the CLUEs (CLimate and Urban Environments) Lab. He received his PhD from Yale University's School of the Environment and was a postdoctoral fellow at the National Center for Atmospheric Research (NCAR).",
        },
      },
      {
        "@type": "Question",
        name: "How does urban form shape heat and material use?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "At the neighborhood scale, denser places need disproportionately less built mass — doubling population density raises built mass by only about 68% (Nature Cities, 2026). Larger homogeneous building clusters cool daytime heat islands (PNAS, 2026). Across the 1,000 largest cities, densifying places also see sharper rises in who is exposed to extreme surface heat than sprawling ones (Scientific Reports, 2025).",
        },
      },
      {
        "@type": "Question",
        name: "What happens to heat exposure as cities densify?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Across the 1,000 largest cities, densifying places see sharper rises in who is exposed to extreme surface heat than sprawling ones (Scientific Reports, 2025). Declining urban density can attenuate rising population exposure to surface heat extremes — but where densification concentrates people onto hot surfaces, exposure can rise faster.",
        },
      },
      {
        "@type": "Question",
        name: "How does building height change flood damage?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Counting building height and flood defenses shifts estimated global flood damage toward Southeast Asia — about 42% of the total versus 15% without those factors (Scientific Reports, 2026).",
        },
      },
      {
        "@type": "Question",
        name: "What urban design choices cool cities?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Larger homogeneous functional building clusters cool daytime surface heat islands. Every extra 100 m of homogeneous building-block scale cuts them by about 0.16 °C (~5%) (PNAS, 2026).",
        },
      },
    ],
  };
}

/**
 * Schema.org dateTime. A calendar day stays that day, at midnight in
 * Asia/Shanghai (UTC+8). Date-only strings are what Search Console flags.
 */
export function schemaDateTime(value: string): string {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return `${trimmed}T00:00:00+08:00`;
  if (/[zZ]$/.test(trimmed) || /[+-]\d{2}:\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}+08:00`;
  return trimmed;
}

function profileDateModified(): string {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return schemaDateTime(day);
}

export function profilePageSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${canonicalUrl("/")}#profilepage`,
    url: canonicalUrl("/"),
    name: "Kangning (Ken) Huang — Academic Portfolio",
    dateCreated: schemaDateTime("2024-01-01"),
    dateModified: profileDateModified(),
    mainEntity: {
      "@id": `${canonicalUrl("/")}#person`,
    },
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${canonicalUrl("/")}#website`,
    url: canonicalUrl("/"),
    name: "Kangning (Ken) Huang",
    alternateName: ["Ken Huang", "Kangning Huang", "黄康宁"],
    description:
      "Academic portfolio of Kangning (Ken) Huang — Assistant Professor of Environmental Studies at NYU Shanghai. Publications, research projects, and teaching.",
    inLanguage: ["en-US", "zh-CN"],
    publisher: {
      "@id": `${canonicalUrl("/")}#person`,
    },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[], homeName = "Home") {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: homeName,
        item: canonicalUrl("/"),
      },
      ...items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 2,
        name: item.name,
        item: canonicalUrl(item.path),
      })),
    ],
  };
}

export function webPageSchema({
  path,
  title,
  description,
  inLanguage = "en-US",
}: {
  path: string;
  title: string;
  description: string;
  inLanguage?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${canonicalUrl(path)}#webpage`,
    url: canonicalUrl(path),
    name: title,
    description,
    inLanguage,
    isPartOf: {
      "@id": `${canonicalUrl("/")}#website`,
    },
    about: {
      "@id": `${canonicalUrl("/")}#person`,
    },
  };
}

/** Article JSON-LD for first-party blog posts. */
export function articleSchema({
  path,
  headline,
  description,
  datePublished,
  image,
  inLanguage = "zh-Hans",
}: {
  path: string;
  headline: string;
  description?: string;
  datePublished: string;
  image?: string;
  inLanguage?: string;
}) {
  const url = canonicalUrl(path);
  const article: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    datePublished,
    url,
    mainEntityOfPage: url,
    inLanguage,
    author: {
      "@type": "Person",
      "@id": `${canonicalUrl("/")}#person`,
      name: "Kangning (Ken) Huang",
      alternateName: "黄康宁",
      url: canonicalUrl("/"),
    },
    publisher: {
      "@id": `${canonicalUrl("/")}#person`,
    },
  };
  if (description) article.description = description;
  if (image) article.image = absoluteUrl(image);
  return article;
}

export function itemListSchema(
  items: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: canonicalUrl(item.path),
    })),
  };
}

export function scholarlyArticleSchema(pub: Publication) {
  const personId = `${canonicalUrl("/")}#person`;
  const underReview = isUnderReview(pub);
  const inPress = isInPress(pub);

  const article: Record<string, unknown> = {
    "@type": "ScholarlyArticle",
    headline: pub.title,
    author: pub.authors.split(", ").map((name) => {
      const trimmed = name.trim();
      // Site owner — link every appearance to the Person entity
      if (/^Kangning Huang$/i.test(trimmed) || /^Kangning \(Ken\) Huang$/i.test(trimmed)) {
        return { "@id": personId };
      }
      const person: Record<string, string> = { "@type": "Person", name: trimmed };
      const url = COAUTHOR_LINKS[trimmed];
      if (url) person.url = url;
      return person;
    }),
  };

  // Do not assert a published journal date for submitted / under-review / in-press items.
  if (underReview) {
    article.creativeWorkStatus = /submitted/i.test(pub.venue)
      ? "Submitted"
      : "UnderReview";
  } else if (inPress) {
    article.creativeWorkStatus = "InPress";
    // Keep the target periodical, but omit datePublished until the issue is out.
    const venueName = pub.venue.replace(/\s*\(in press\).*$/i, "").replace(/\s*;.*$/, "").trim();
    if (venueName) {
      article.isPartOf = { "@type": "Periodical", name: venueName };
    }
  } else {
    article.datePublished = `${pub.year}`;
    if (pub.venue) {
      article.isPartOf = { "@type": "Periodical", name: pub.venue };
    }
  }

  const sameAs: string[] = [];
  if (pub.doi) sameAs.push(`https://doi.org/${pub.doi}`);
  if (pub.url && /^https?:\/\//.test(pub.url)) sameAs.push(pub.url);
  if (pub.preprint && /^https?:\/\//.test(pub.preprint)) sameAs.push(pub.preprint);
  if (sameAs.length === 1) article.sameAs = sameAs[0];
  else if (sameAs.length > 1) article.sameAs = sameAs;

  if (pub.url) article.url = pub.url;
  else if (pub.doi) article.url = `https://doi.org/${pub.doi}`;

  if (pub.keywords && pub.keywords.length > 0) article.keywords = pub.keywords.join(", ");
  if (pub.highlights && pub.highlights.length > 0) article.abstract = pub.highlights.join(". ");
  if (pub.citationCount > 0) {
    article.interactionStatistic = {
      "@type": "InteractionCounter",
      interactionType: { "@type": "CiteAction" },
      userInteractionCount: pub.citationCount,
    };
  }
  return article;
}

export function scholarlyArticleListSchema(pubs: Publication[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: pubs.map((pub, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: scholarlyArticleSchema(pub),
    })),
  };
}


/**
 * VideoObject JSON-LD for publications that carry a site-hosted highlight video.
 * Returns one VideoObject per publication (empty array when none).
 */
export function highlightVideoSchemas(pubs: Publication[]) {
  return pubs
    .filter((pub) => Boolean(pub.highlightVideo))
    .map((pub) => {
      const video: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: pub.highlightVideoCaption ?? pub.title,
        description: `Animated summary of the paper \u201c${pub.title}\u201d (${pub.authors}${
          pub.venue ? `, ${pub.venue}` : ""
        }).${pub.highlights && pub.highlights.length > 0 ? ` ${pub.highlights[0]}.` : ""}`,
        contentUrl: absoluteUrl(pub.highlightVideo as string),
        inLanguage: "en",
        author: { "@id": `${canonicalUrl("/")}#person` },
        about: {
          "@type": "ScholarlyArticle",
          headline: pub.title,
          ...(pub.url ? { url: pub.url } : {}),
          ...(pub.doi ? { sameAs: `https://doi.org/${pub.doi}` } : {}),
        },
      };
      if (pub.highlightVideoPoster) video.thumbnailUrl = absoluteUrl(pub.highlightVideoPoster);
      if (pub.highlightVideoUploadDate) {
        video.uploadDate = schemaDateTime(pub.highlightVideoUploadDate);
      }
      if (pub.highlightVideoDuration) video.duration = pub.highlightVideoDuration;
      return video;
    });
}
