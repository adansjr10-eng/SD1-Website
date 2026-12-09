import { BookOpen, Plus } from "lucide-react";
import type { ReactNode } from "react";
import type { Entry } from "@/lib/data";
import { entrySection } from "@/lib/project-content";
import { sd1SectionEntries } from "@/lib/senior-design";
import { TechnicalRecordCard } from "./project-library";

type ResearchProps = {
  entries: Entry[];
  onEdit?: (entry: Entry) => void;
  renderEvidence?: (entry: Entry) => ReactNode;
};

const researchSections = {
  bearings: {
    title: "Passenger Bearing Research",
    description:
      "Explore the test bearing, axlebox interfaces, and the inspection work made possible by the six passenger rail bearings received in December.",
  },
  suspension: {
    title: "Primary Suspension Research",
    description:
      "Follow the relationship between the passenger bogie, primary suspension, and the representative coil spring arrangement in the proposed tester.",
  },
};

export function ResearchSection({
  section,
  entries,
  onEdit,
  onNew,
  renderEvidence,
}: ResearchProps & {
  section: keyof typeof researchSections;
  onNew?: () => void;
}) {
  const current = sd1SectionEntries(entries, section);
  const currentIds = new Set(current.map((entry) => entry.id));
  const additional = entries.filter(
    (entry) => entrySection(entry) === section && !currentIds.has(entry.id),
  );
  const { title, description } = researchSections[section];
  const renderCard = (entry: Entry) => (
    <TechnicalRecordCard
      key={entry.id}
      entry={entry}
      onEdit={entries.some(({ id }) => id === entry.id) ? onEdit : undefined}
      evidence={renderEvidence?.(entry)}
    />
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {onNew && (
          <button className="button primary" onClick={onNew}>
            <Plus size={16} /> New entry
          </button>
        )}
      </div>
      <div className="article-grid">{current.map(renderCard)}</div>
      {additional.length > 0 && (
        <section aria-label="Additional research">
          <div className="section-title">
            <h2>Additional research</h2>
          </div>
          <div className="article-grid">{additional.map(renderCard)}</div>
        </section>
      )}
    </>
  );
}

export function TestEquipmentReferences({
  entries,
  onEdit,
  renderEvidence,
}: ResearchProps) {
  const current = sd1SectionEntries(entries, "testers").filter(
    (entry) => entry.kind === "research",
  );
  const currentIds = new Set(current.map((entry) => entry.id));
  const additional = entries.filter(
    (entry) =>
      entry.kind === "research" &&
      entrySection(entry) === "testers" &&
      !currentIds.has(entry.id),
  );
  const references = [...current, ...additional];

  if (!references.length) return null;
  return (
    <section aria-labelledby="tester-references">
      <div className="section-title">
        <h2 id="tester-references">
          <BookOpen size={18} aria-hidden="true" /> Test equipment references
        </h2>
      </div>
      <p className="muted">
        These records describe research context and equipment scope. Use the
        comparison tool above for records with comparable bearing-test data.
      </p>
      <div className="article-grid">
        {references.map((entry) => (
          <TechnicalRecordCard
            key={entry.id}
            entry={entry}
            onEdit={entries.some(({ id }) => id === entry.id) ? onEdit : undefined}
            evidence={renderEvidence?.(entry)}
          />
        ))}
      </div>
    </section>
  );
}
