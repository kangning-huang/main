"use client";

import Link from "next/link";
import { useState } from "react";
import { LINKS } from "@/lib/constants";
import { useLanguage } from "@/lib/language-context";
import LanguageToggle from "./LanguageToggle";
import LangHrefLink from "./LangHrefLink";

const NAV_ITEMS: { en: string; zh: string; href: string; zhHref?: string }[] = [
  { en: "Atlas", zh: "地图集", href: "/atlas" },
  { en: "Research", zh: "研究", href: "/research", zhHref: "/zh/research" },
  { en: "Publications", zh: "论文", href: "/publications", zhHref: "/zh/publications" },
  { en: "Reach", zh: "学术影响", href: "/reach", zhHref: "/zh/reach" },
  { en: "Lab", zh: "实验室", href: "/lab", zhHref: "/zh/lab" },
  { en: "Teaching", zh: "教学", href: "/teaching", zhHref: "/zh/teaching" },
  { en: "News", zh: "动态", href: "/news", zhHref: "/zh/news" },
  { en: "Blog", zh: "博客", href: "/blog", zhHref: "/zh/blog" },
];

const EXTERNAL_LINKS = [
  { en: "Scholar", zh: "谷歌学术", href: LINKS.googleScholar },
  { en: "GitHub", zh: "GitHub", href: LINKS.github },
  { en: "CV", zh: "简历", href: "/CV_Kangning_Huang.pdf" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { language } = useLanguage();

  return (
    <header className="sticky top-0 z-50 bg-paper/90 backdrop-blur-md border-b border-rule-faint">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 lg:px-8">
        <Link
          href="/"
          className="font-display text-xl tracking-tight text-ink hover:text-ember transition-colors duration-300"
        >
          {language === "zh" ? "黄康宁" : "K. Huang"}
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <LangHrefLink
              key={item.href}
              href={item.href}
              zhHref={item.zhHref}
              className="link-underline px-3 py-1.5 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
            >
              {language === "zh" ? item.zh : item.en}
            </LangHrefLink>
          ))}
          <span className="mx-2 h-4 w-px bg-rule" />
          {EXTERNAL_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline px-3 py-1.5 text-sm font-medium text-ink-faint hover:text-ink transition-colors"
            >
              {language === "zh" ? item.zh : item.en}
              <span className="ml-1 text-[10px] opacity-50">&#8599;</span>
            </a>
          ))}
          <span className="mx-1 h-4 w-px bg-rule" />
          <LanguageToggle />
        </nav>

        {/* Mobile menu button */}
        <div className="flex items-center gap-3 md:hidden">
          <LanguageToggle />
          <button
            className="relative flex h-8 w-8 flex-col items-center justify-center gap-[5px]"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={language === "zh" ? "展开或收起菜单" : "Toggle menu"}
          >
            <span
              className={`h-[1.5px] w-5 bg-ink transition-all duration-300 ${menuOpen ? "translate-y-[6.5px] rotate-45" : ""}`}
            />
            <span
              className={`h-[1.5px] w-5 bg-ink transition-all duration-300 ${menuOpen ? "opacity-0 scale-x-0" : ""}`}
            />
            <span
              className={`h-[1.5px] w-5 bg-ink transition-all duration-300 ${menuOpen ? "-translate-y-[6.5px] -rotate-45" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden border-t border-rule-faint bg-paper transition-all duration-300 md:hidden ${
          menuOpen ? "max-h-[32rem] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <nav className="px-6 py-4">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <LangHrefLink
                key={item.href}
                href={item.href}
                zhHref={item.zhHref}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-paper-warm hover:text-ink transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                {language === "zh" ? item.zh : item.en}
              </LangHrefLink>
            ))}
            <div className="my-2 h-px bg-rule-faint" />
            {EXTERNAL_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-faint hover:bg-paper-warm hover:text-ink transition-colors"
              >
                {language === "zh" ? item.zh : item.en}
                <span className="ml-1 text-[10px]">&#8599;</span>
              </a>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
