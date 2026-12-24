"use client";

import { useLanguage } from "@/lib/language-context";

/** Chinese /projects keeps this line; the English page dropped the duplicate subtitle. */
export default function ZhProjectsAcademicNote() {
  const { language } = useLanguage();
  if (language !== "zh") return null;
  return (
    <p className="mt-1 text-sm text-ink-muted">
      这些地图和交互工具展示论文中的具体研究结果。
    </p>
  );
}
