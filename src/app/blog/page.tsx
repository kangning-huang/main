import type { Metadata } from "next";
import Link from "next/link";
import { LINKS } from "@/lib/constants";
import { fetchBlogPosts } from "@/lib/blog";
import { canonicalUrl, withOpenGraphDefaults, pageTitle, webPageSchema, breadcrumbSchema } from "@/lib/seo";
import { pairedAlternates } from "@/lib/locale-paths";
import T from "@/components/T";
import BlogSubscribe from "@/components/BlogSubscribe";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Writing on cities, climate, autonomous vehicles, and more by Kangning (Ken) Huang.",
  alternates: pairedAlternates("/blog"),
  openGraph: withOpenGraphDefaults({
    type: "website",
    title: pageTitle("Blog"),
    description:
      "Writing on cities, climate, autonomous vehicles, and more by Kangning (Ken) Huang.",
    url: canonicalUrl("/blog"),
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

export default async function BlogPage() {
  const posts = await fetchBlogPosts();
  const pageSchema = webPageSchema({
    path: "/blog",
    title: "Blog",
    description:
      "Writing on cities, climate, autonomous vehicles, and more by Kangning (Ken) Huang.",
  });

  const breadcrumbs = breadcrumbSchema([{ name: "Blog", path: "/blog" }]);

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
      <div className="mx-auto max-w-6xl px-6 py-12 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl text-ink">
            <T en="Blog" zh="博客" />
          </h1>
          <p className="mt-2 text-ink-muted">
            <T
              en="I write about cities, climate, autonomous vehicles, and other topics."
              zh="我写城市、气候等话题。英文文章发表在 Substack，中文文章发表在微信公众号「反直觉手记」。"
            />
          </p>
          <p className="mt-3">
            <Link
              href="/zh/blog"
              className="link-underline text-sm font-medium text-ember"
            >
              中文博客
            </Link>
          </p>
        </div>
        <BlogSubscribe />
      </div>

      {posts.length > 0 ? (
        <div className="mt-10">
          {/* Featured / lead post */}
          <a
            href={posts[0].url}
            target="_blank"
            rel="noopener noreferrer"
            className="card-hover group block overflow-hidden rounded-xl border border-rule bg-paper"
          >
            {posts[0].coverImage && (
              <div className="overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={posts[0].coverImage}
                  alt={posts[0].title}
                  className="h-64 w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] md:h-80"
                />
              </div>
            )}
            <div className="p-6 md:p-8">
              <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-ink-faint">
                <span>{posts[0].date}</span>
                {posts[0].wordcount && (
                  <>
                    <span className="h-0.5 w-0.5 rounded-full bg-ink-faint" />
                    <span>{Math.ceil(posts[0].wordcount / 250)} <T en="min read" zh="分钟读完" /></span>
                  </>
                )}
              </div>
              <h2 className="mt-3 font-display text-2xl leading-snug text-ink transition-colors group-hover:text-ember md:text-3xl">
                {posts[0].title}
              </h2>
              {posts[0].subtitle && (
                <p className="mt-2 font-display text-lg italic text-ink-faint">
                  {posts[0].subtitle}
                </p>
              )}
              {posts[0].excerpt && (
                <p className="mt-4 text-[15px] leading-[1.7] text-ink-muted">
                  {posts[0].excerpt}...
                </p>
              )}
              <p className="mt-5 text-sm font-medium text-ember">
                <T en="Continue reading →" zh="继续阅读 →" />
              </p>
            </div>
          </a>

          {/* Remaining posts in 2-col grid */}
          {posts.length > 1 && (
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {posts.slice(1).map((post, i) => (
                <a
                  key={i}
                  href={post.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="card-hover group block overflow-hidden rounded-xl border border-rule bg-paper"
                >
                  {post.coverImage && (
                    <div className="overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wider text-ink-faint">
                      <span>{post.date}</span>
                      {post.wordcount && (
                        <>
                          <span className="h-0.5 w-0.5 rounded-full bg-ink-faint" />
                          <span>{Math.ceil(post.wordcount / 250)} <T en="min read" zh="分钟读完" /></span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-2.5 font-display text-xl leading-snug text-ink transition-colors group-hover:text-ember">
                      {post.title}
                    </h2>
                    {post.subtitle && (
                      <p className="mt-1.5 text-sm italic text-ink-faint">
                        {post.subtitle}
                      </p>
                    )}
                    {post.excerpt && (
                      <p className="mt-3 flex-1 text-sm leading-[1.7] text-ink-muted line-clamp-6">
                        {post.excerpt}
                      </p>
                    )}
                    <p className="mt-4 text-sm font-medium text-ember">
                      <T en="Continue reading →" zh="继续阅读 →" />
                    </p>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-10 rounded-xl border border-rule p-8 text-center">
          <p className="text-ink-muted">
            <T
              en="Posts are loading from Substack. You can also read them directly on Substack:"
              zh="正在加载文章。你也可以扫码关注微信公众号「反直觉手记」，或直接前往 Substack 阅读。"
            />
          </p>
          <a
            href={LINKS.substack}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center font-medium text-ember transition-colors hover:text-ember-dark"
          >
            kangninghuang.substack.com &#8599;
          </a>
        </div>
      )}
      </div>
    </>
  );
}
