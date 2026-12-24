import T from "@/components/T";
import { PROJECT_CARD_FACTS } from "@/lib/constants";

/** Unique facts that used to appear only as project-card tags. */
export default function ProjectCardFacts({ title }: { title: string }) {
  const facts = PROJECT_CARD_FACTS[title];
  if (!facts?.length) return null;
  return (
    <p className="mt-3 text-xs text-ink-faint">
      {facts.map((fact, i) => (
        <span key={fact.en}>
          {i > 0 ? " · " : ""}
          <T en={fact.en} zh={fact.zh} />
        </span>
      ))}
    </p>
  );
}
