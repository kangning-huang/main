"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/language-context";
import { languageSwitchTarget } from "@/lib/locale-paths";

const className =
  "rounded-full border border-rule px-2.5 py-1 text-xs font-medium text-ink-muted transition-all hover:border-ember hover:text-ember";

export default function LanguageToggle() {
  const pathname = usePathname();
  const { language, toggleLanguage } = useLanguage();
  const target = languageSwitchTarget(pathname);

  if (target) {
    const label = target.toZh ? "切换到中文" : "Switch to English";
    return (
      <Link href={target.href} className={className} aria-label={label} title={label}>
        {target.toZh ? "中文" : "EN"}
      </Link>
    );
  }

  return (
    <button
      onClick={toggleLanguage}
      className={className}
      aria-label={language === "en" ? "切换到中文" : "Switch to English"}
      title={language === "en" ? "切换到中文" : "Switch to English"}
    >
      {language === "en" ? "中文" : "EN"}
    </button>
  );
}
