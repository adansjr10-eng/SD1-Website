"use client";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowRight, BookOpen, ChevronDown, Clock3, Users } from "lucide-react";
import type { Entry } from "@/lib/data";
import { progressStatus, progressDate } from "@/lib/progress";
import { ActivityBadge, ProgressRecordFields } from "./progress-record";
import {
  reviewLabels,
  entryHref,
  entrySection,
  designTopics,
  wheelRpm,
  type ReviewState,
  type Citation,
} from "@/lib/project-content";
import { sd1SectionEntries } from "@/lib/senior-design";
import { CurrentDesignMedia } from "./current-cad";
export function ReviewBadge({ state }: { state?: ReviewState }) {
  return (
    <span className={`review-badge state-${state || "pending"}`}>
      {reviewLabels[state || "pending"]}
    </span>
  );
}
export function Provenance({ sources }: { sources?: Citation[] }) {
  return (
    <section className="provenance-block">
      <h2>Evidence & provenance</h2>
      {sources?.length ? (
        <ol>
          {sources.map((c, i) => (
            <li key={i}>
              <strong>{c.document}</strong>
              <span>
                {c.date || "Source date not supplied"} ·{" "}
                {c.locator || "Location pending"}
              </span>
              <small>
                {c.priority || "baseline"}
                {c.availability === "not-provided"
                  ? " · Original document not supplied"
                  : ""}
              </small>
              {c.url && /^https?:\/\//i.test(c.url) && (
                <a href={c.url} target="_blank" rel="noopener noreferrer">
                  Open source ↗
                </a>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted">
          No provenance recorded. Add a source, source date, and page/section
          reference before treating this as a verified engineering claim.
        </p>
      )}
    </section>
  );
}
export function StructuredEntry({
  entry,
  showCalculator = true,
}: {
  entry: Entry;
  showCalculator?: boolean;
}) {
  const d = entry.details || {};
  return (
    <div className="structured-entry">
      {d.progress && (
        <section className="progress-record">
          <ActivityBadge status={progressStatus(entry)} />
          <p>
            Source as of {d.progress.as_of || "date not recorded"}
            {d.event_date ? ` · ${progressDate(entry)}` : ""}
          </p>
          <ProgressRecordFields entry={entry} />
        </section>
      )}
      {d.rows?.length ? (
        <section>
          <h2>Specification & requirement register</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Recorded information</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {d.rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.label}</td>
                    <td>{r.value || "Pending technical confirmation"}</td>
                    <td>
                      <ReviewBadge state={r.state} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {d.functions?.length ? (
        <section>
          <h2>Functional decomposition — WHAT</h2>
          <p className="muted">
            Functions describe required behavior. Candidate components describe
            HOW and are evaluated separately.
          </p>
          <div
            className="functional-map"
            role="img"
            aria-label={"Tester functions: " + d.functions.join("; ")}
          >
            <div className="function-root">Passenger bearing test platform</div>
            <div className="function-branches">
              {d.functions.map((f, i) => (
                <div key={i}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {f}
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}
      {d.options?.length ? (
        <section>
          <h2>Candidate approaches — HOW</h2>
          <p className="muted">
            Review status applies to each option. This table does not imply an
            approved concept selection.
          </p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Function</th>
                  <th>Candidate</th>
                  <th>Evaluation / design lesson</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {d.options.map((o, i) => (
                  <tr key={i}>
                    <td>{o.function}</td>
                    <td>{o.candidate}</td>
                    <td>{o.reason}</td>
                    <td>
                      <ReviewBadge state={o.state} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {d.people?.length ? (
        <section>
          <h2>Team & advisors</h2>
          <div className="people-grid">
            {d.people.map((p, i) => (
              <article key={i}>
                <span className="person-avatar">
                  <Users size={19} />
                </span>
                <strong>{p.name}</strong>
                <small>{p.role}</small>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {d.decisions?.length ? (
        <section>
          <h2>Design decision history</h2>
          <div className="decision-history">
            {d.decisions.map((r, i) => (
              <article key={i}>
                <span>{r.date || "Date pending"}</span>
                <div>
                  <strong>{r.decision}</strong>
                  <p>{r.basis}</p>
                  <ReviewBadge state={r.state} />
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {showCalculator && d.calculation === "wheel-rpm" ? <WheelCalculator /> : null}
    </div>
  );
}
export function WheelCalculator() {
  const [speed, setSpeed] = useState(""),
    [diameter, setDiameter] = useState("");
  const [metric, setMetric] = useState(false);
  const unitsId = useId();
  let result: number | undefined,
    error = "";
  if (speed !== "" && diameter !== "") {
    try {
      result = wheelRpm(
        metric ? Number(speed) / 1.609344 : Number(speed),
        metric ? Number(diameter) / 25.4 : Number(diameter),
      );
    } catch (e) {
      error = (e as Error).message;
    }
  }
  return (
    <section className="panel wheel-calculator">
      <div className="panel-heading">
        <h2>Wheel speed to shaft rotation</h2>
        <div>
          <label htmlFor={unitsId}>Units</label>
          <select
            id={unitsId}
            value={metric ? "metric" : "imperial"}
            onChange={(event) => {
              setMetric(event.target.value === "metric");
              setSpeed("");
              setDiameter("");
            }}
          >
            <option value="imperial">mph and in</option>
            <option value="metric">km/h and mm</option>
          </select>
        </div>
      </div>
      <div className="formula">
        {metric
          ? "RPM = speed (km/h) × 1,000,000 ÷ [60 × π × diameter (mm)]"
          : "RPM = 1056 × speed (mph) ÷ [π × diameter (in)]"}
      </div>
      <div className="form-grid">
        <label>
          Vehicle speed ({metric ? "km/h" : "mph"})
          <input
            type="number"
            min="0"
            step="any"
            value={speed}
            onChange={(e) => setSpeed(e.target.value)}
          />
        </label>
        <label>
          Effective wheel diameter ({metric ? "mm" : "in"})
          <input
            type="number"
            min="0"
            step="any"
            value={diameter}
            onChange={(e) => setDiameter(e.target.value)}
          />
        </label>
      </div>
      <output aria-live="polite">
        {error ||
          (result === undefined
            ? "Enter source-backed inputs to calculate rotational speed."
            : `${result.toLocaleString(undefined, { maximumFractionDigits: 2 })} RPM · estimate from the entered values`)}
      </output>
      <details>
        <summary>Assumptions, units & limitations</summary>
        <p>
          The rolling relationship n = v ÷ (πD) gives shaft revolutions per
          minute when speed is expressed as distance per minute and diameter
          uses the same distance unit. It assumes pure rolling at the effective
          wheel diameter and bearing inner-ring rotation at axle speed. Use the
          result as a kinematic estimate for the drive design.
        </p>
      </details>
    </section>
  );
}
const sectionTitles: Record<string, string> = {
  engineering: "Engineering Design",
  progress: "Project Progress",
  team: "Our Team",
  calculations: "Engineering Calculations",
};
export function TechnicalRecordCard({
  entry,
  onEdit,
  evidence,
}: {
  entry: Entry;
  onEdit?: (e: Entry) => void;
  evidence?: ReactNode;
}) {
  return (
    <article className="panel knowledge-card">
      <div className="card-kicker">
        {entry.category !== entry.title && (
          <span>{entry.category || "Engineering record"}</span>
        )}
        {entry.status === "draft" && <span>Private draft</span>}
      </div>
      <h2>
        <Link href={entryHref(entry)}>{entry.title}</Link>
      </h2>
      <p>{entry.summary}</p>
      <details>
        <summary>
          Technical details <ChevronDown size={16} />
        </summary>
        {entry.body && (
          <div className="prose">
            <ReactMarkdown>{entry.body}</ReactMarkdown>
          </div>
        )}
        <StructuredEntry entry={entry} showCalculator={false} />
        {evidence}
        {!!entry.provenance?.length && <Provenance sources={entry.provenance} />}
      </details>
      <div className="knowledge-footer">
        <Link href={entryHref(entry)} className="text-link">
          Open technical record <ArrowRight size={14} />
        </Link>
        {onEdit && (
          <button
            type="button"
            className="text-button"
            aria-label={`Edit ${entry.title}`}
            onClick={() => onEdit(entry)}
          >
            Edit record
          </button>
        )}
      </div>
    </article>
  );
}
export function ProjectSection({
  section,
  entries,
  onEdit,
  onNew,
  renderEvidence,
}: {
  section: string;
  entries: Entry[];
  onEdit?: (e: Entry) => void;
  onNew?: () => void;
  renderEvidence?: (entry: Entry) => ReactNode;
}) {
  const [topic, setTopic] = useState("");
  const current = sd1SectionEntries(entries, section);
  const currentIds = new Set(current.map((e) => e.id));
  const existing = entries.filter(
    (e) => entrySection(e) === section && !currentIds.has(e.id),
  );
  const matchesTopic = (entry: Entry) =>
    !topic || entry.title === topic || entry.category === topic;
  const items = current.filter(matchesTopic);
  const otherItems = existing.filter(matchesTopic);
  const storedIds = new Set(entries.map((entry) => entry.id));
  const renderCard = (entry: Entry) => (
    <TechnicalRecordCard
      key={entry.id}
      entry={entry}
      onEdit={storedIds.has(entry.id) ? onEdit : undefined}
      evidence={renderEvidence?.(entry)}
    />
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{sectionTitles[section] || section}</h1>
          <p>
            {section === "engineering"
              ? "Follow Sixth Gear’s design from functional decomposition and concept selection to the current SolidWorks assembly, manufacturing preparation, and planned validation."
              : section === "progress"
                ? "Evidence-based milestones; activity dates are distinct from record edit dates."
                : section === "team"
                  ? "Team identity and advisor roles appear after editorial review."
                : "Review the working speed and pressure calculations, preliminary drive and shaft estimates, and structural checks from Senior Design I."}
          </p>
        </div>
        {onNew && (
          <button className="button primary" onClick={onNew}>
            Add entry
          </button>
        )}
      </div>
      {section === "engineering" && (
        <div className="design-tabs" aria-label="Engineering design topics">
          <Link className="button" href="/calculations">
            Calculation index →
          </Link>
          <button
            className={!topic ? "active" : ""}
            aria-pressed={!topic}
            onClick={() => setTopic("")}
          >
            All design records
          </button>
          {designTopics.map((t) => (
            <button
              key={t}
              className={topic === t ? "active" : ""}
              aria-pressed={topic === t}
              onClick={() => setTopic(t)}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      {section === "engineering" &&
        (!topic || topic === "CAD drawings and models") && (
          <section className="panel" aria-labelledby="engineering-cad">
            <div className="panel-heading">
              <h2 id="engineering-cad">Current SolidWorks assembly</h2>
            </div>
            <CurrentDesignMedia />
          </section>
        )}
      {section === "calculations" && <WheelCalculator />}
      {section === "progress" ? (
        <div className="project-timeline">
          {[...items]
            .sort((a, b) =>
              (b.details?.event_date || "").localeCompare(
                a.details?.event_date || "",
              ),
            )
            .map((e) => (
              <article className="panel" key={e.id}>
                <div className="timeline-date">
                  <Clock3 size={16} />
                  {e.details?.event_date || "Activity date not recorded"}
                </div>
                <ReviewBadge state={e.review_state} />
                <h2>
                  <Link href={entryHref(e)}>{e.title}</Link>
                </h2>
                <p>{e.summary}</p>
                <Provenance sources={e.provenance} />
                {onEdit && (
                  <button className="button" onClick={() => onEdit(e)}>
                    Edit milestone
                  </button>
                )}
              </article>
            ))}
        </div>
      ) : (
        <div className="article-grid">{items.map(renderCard)}</div>
      )}
      {otherItems.length > 0 && (
        <section aria-label="Additional records">
          <div className="section-title">
            <h2>Additional records</h2>
          </div>
          <div className="article-grid">{otherItems.map(renderCard)}</div>
        </section>
      )}
      {!items.length && !otherItems.length && (
        <div className="empty">
          <BookOpen />
          <h2>No reviewed entries available</h2>
          <p>
            Private drafts and unpublished source documents remain with the
            team. Editors can import the owner brief, add source-backed
            material, and publish selected records after review.
          </p>
          {section === "progress" && (
            <small>
              No historical meeting dates or completed milestones are inferred.
            </small>
          )}
        </div>
      )}
    </>
  );
}
export function ReviewGuide() {
  return (
    <details className="review-guide">
      <summary>How to read project status</summary>
      <div>
        {Object.entries(reviewLabels).map(([state, label]) => (
          <p key={state}>
            <ReviewBadge state={state as ReviewState} />
            <span>
              {
                (
                  {
                    confirmed:
                      "Supported by an approved source or verified decision.",
                    preliminary:
                      "Proposed target or concept awaiting validation.",
                    pending:
                      "Technical evidence, documentation, or confirmation is still required.",
                    completed:
                      "An activity has demonstrably finished; source and date should be recorded.",
                    planned: "Future analysis, fabrication, or testing.",
                  } as Record<string, string>
                )[state]
              }
            </span>
          </p>
        ))}
      </div>
      <small>
        Engineering maturity is separate from draft/publication status.
        Publishing an entry does not make its technical claims confirmed.
      </small>
    </details>
  );
}
