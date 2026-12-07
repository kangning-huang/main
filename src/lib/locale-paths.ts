import type { Metadata } from "next";
import { canonicalUrl, pageTitle, withOpenGraphDefaults } from "@/lib/seo";

/**
 * English routes that have a real Chinese URL. The header language
 * control links these pairs. Pages not listed keep the client-side toggle.
 */
export const EN_TO_ZH: Record<string, string> = {
  "/blog": "/zh/blog",
  "/publications": "/zh/publications",
  "/research": "/zh/research",
  "/teaching": "/zh/teaching",
  "/reach": "/zh/reach",
  "/projects": "/zh/projects",
  "/news": "/zh/news",
  "/lab": "/zh/lab",
};

const ZH_TO_EN: Record<string, string> = Object.fromEntries(
  Object.entries(EN_TO_ZH).map(([en, zh]) => [zh, en]),
);

export function normalizePath(pathname: string | null | undefined): string {
  if (!pathname) return "/";
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

/** Crawlable language switch. Null when this URL has no translated counterpart. */
export function languageSwitchTarget(
  pathname: string | null | undefined,
): { href: string; toZh: boolean } | null {
  const path = normalizePath(pathname);
  const zh = EN_TO_ZH[path];
  if (zh) return { href: zh, toZh: true };
  const en = ZH_TO_EN[path];
  if (en) return { href: en, toZh: false };
  return null;
}

export type LocaleView = {
  path: string;
  schemaTitle: string;
  breadcrumbName: string;
  inLanguage: string;
  description: string;
};

export function resolveLocale(view: Partial<LocaleView> | undefined, fallback: LocaleView): LocaleView {
  return {
    path: view?.path ?? fallback.path,
    schemaTitle: view?.schemaTitle ?? fallback.schemaTitle,
    breadcrumbName: view?.breadcrumbName ?? fallback.breadcrumbName,
    inLanguage: view?.inLanguage ?? fallback.inLanguage,
    description: view?.description ?? fallback.description,
  };
}

/** Self canonical plus hreflang. Does not change the English canonical URL. */
export function pairedAlternates(enPath: string) {
  const zhPath = EN_TO_ZH[enPath];
  return {
    canonical: canonicalUrl(enPath),
    languages: {
      en: canonicalUrl(enPath),
      "zh-Hans": canonicalUrl(zhPath),
    },
  };
}

export function zhSectionMetadata({
  enPath,
  title,
  description,
}: {
  enPath: string;
  title: string;
  description: string;
}): Metadata {
  const zhPath = EN_TO_ZH[enPath];
  const url = canonicalUrl(zhPath);
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        en: canonicalUrl(enPath),
        "zh-Hans": url,
      },
    },
    openGraph: withOpenGraphDefaults({
      type: "website",
      locale: "zh_CN",
      title: pageTitle(title),
      description,
      url,
      images: [
        {
          url: "/og-default.jpg",
          width: 1200,
          height: 630,
          alt: "黄康宁 — 上海纽约大学",
        },
      ],
    }),
  };
}
