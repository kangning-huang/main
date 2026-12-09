/**
 * Talks listed at /presentations.
 *
 * To add a deck:
 * 1. Save the self-contained HTML at
 *    public/presentations/<slug>.html
 *    The file is served as its own document. Do not wrap it in the site layout.
 * 2. Add an entry below.
 *
 * The static export emits /presentations/<slug> from that file.
 * scripts/seo-static-aliases.mjs adds /presentations/<slug>/ as a stub
 * that points at the clean URL, same as other pages on this site.
 */

export type Presentation = {
  /** URL slug. The file is public/presentations/<slug>.html */
  slug: string;
  /** ISO date (YYYY-MM-DD), as printed on the title slide. */
  date: string;
  venue: string;
  /** Document title. Do not paraphrase the deck. */
  title: string;
};

export const PRESENTATIONS: Presentation[] = [
  {
    slug: "2026-12-14-hkust-gz-how-not-to-use-ai",
    date: "2026-12-14",
    venue: "HKUST (Guangzhou)",
    title: "How (not) to use AI",
  },
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function presentationPath(slug: string): string {
  return `/presentations/${slug}`;
}

/** Newest first. Equal dates keep the order in PRESENTATIONS. */
export function presentationsNewestFirst(): Presentation[] {
  return PRESENTATIONS.map((talk, index) => ({ talk, index })).sort((a, b) => {
    if (a.talk.date === b.talk.date) return a.index - b.index;
    return a.talk.date < b.talk.date ? 1 : -1;
  }).map(({ talk }) => talk);
}

export function formatPresentationDate(isoDate: string): { en: string; zh: string } {
  const [year, month, day] = isoDate.split("-").map(Number);
  return {
    en: `${day} ${MONTHS[month - 1]} ${year}`,
    zh: `${year}年${month}月${day}日`,
  };
}
