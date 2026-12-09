"use client";
import { useState } from "react";
import { Upload, FileText } from "lucide-react";
import { buildBriefBundle } from "@/lib/brief-import";
import {
  isPresentationBrief,
  buildPresentationBundle,
} from "@/lib/presentation-import";
import { isProgressBrief, buildProgressBundle } from "@/lib/progress-import";
import { validateBundle, type ImportBundle } from "@/lib/project-content";
import {
  validateReviewBundle,
  type ReviewImportBundle,
  type ReviewPlan,
} from "@/lib/review-import";
import { supabase } from "@/lib/supabase";
import { ReviewBadge } from "./project-library";
import { ActivityBadge } from "./progress-record";
import ReviewedImportPlan from "./reviewed-import-plan";
export default function PrivateImport({
  onDone,
}: {
  onDone: () => Promise<void>;
}) {
  const [text, setText] = useState(""),
    [bundle, setBundle] = useState<ImportBundle | null>(null),
    [reviewBundle, setReviewBundle] = useState<ReviewImportBundle | null>(null),
    [plan, setPlan] = useState<ReviewPlan | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState("");
  function resetPreview() {
    setBundle(null);
    setReviewBundle(null);
    setPlan(null);
    setError("");
    setResult("");
  }
  async function preview() {
    resetPreview();
    setBusy(true);
    try {
      const value = text.trim().startsWith("{")
        ? JSON.parse(text)
        : isPresentationBrief(text)
          ? buildPresentationBundle(text)
          : isProgressBrief(text)
            ? buildProgressBundle(text)
            : buildBriefBundle(text);
      if (value?.format === "pbt-private-drafts-v2") {
        validateReviewBundle(value);
        const nextPlan = await review(value, "preview");
        setReviewBundle(value);
        setPlan(nextPlan);
        return;
      }
      validateBundle(value);
      setBundle(value);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function readFile(file?: File) {
    if (!file) return;
    resetPreview();
    setText("");
    setBusy(true);
    try {
      if (file.size > 2 * 1024 * 1024) {
        throw new Error("Use a text or JSON review bundle smaller than 2 MB.");
      }
      setText(await file.text());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function review(
    source: ReviewImportBundle,
    operation: "preview" | "stage" | "apply" | "publish",
    signature?: string,
  ): Promise<ReviewPlan> {
    if (!supabase) throw new Error("Connect Supabase to preview existing projects.");
    const { data, error } = await supabase.rpc("review_project_drafts", {
      items: source.entries,
      revision: source.revision,
      operation,
      expected_signature: signature,
    });
    if (error) {
      throw new Error(error.code === "PGRST202"
        ? "Apply supabase/migrations/202612_sdi_review_import.sql in the Supabase SQL editor, then preview again."
        : error.message);
    }
    return data as ReviewPlan;
  }
  async function approve(operation: "stage" | "apply" | "publish") {
    if (!reviewBundle || !plan) return;
    setBusy(true);
    setError("");
    setResult("");
    try {
      const next = await review(reviewBundle, operation, plan.signature);
      setPlan(next);
      const applied = `${next.applied} ${next.applied === 1 ? "update" : "updates"}`;
      setResult(operation === "stage"
        ? `Created ${next.created} team-only drafts and staged ${next.staged} existing-record updates for review. Published content is unchanged.`
        : operation === "apply"
          ? `Applied ${applied} to draft records. Review and publish those records separately.`
          : `Published ${applied} with the existing records’ public or team visibility.`);
      await onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function importDrafts() {
    if (!supabase || !bundle) return;
    setBusy(true);
    setError("");
    try {
      validateBundle(bundle);
      const { data, error } = await supabase.rpc("import_project_drafts", {
        items: bundle.entries,
      });
      if (error)
        throw new Error(
          error.code === "PGRST202"
            ? "Apply supabase/migrations/202610_project_content.sql in the SQL editor, then retry."
            : error.message,
        );
      setResult(
        `${data.inserted} team-only drafts inserted; ${data.skipped} existing import keys skipped. Nothing was published.`,
      );
      await onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel private-import">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">PRIVATE EDITORIAL IMPORT</span>
          <h2>Prepare project drafts</h2>
        </div>
        <FileText size={23} />
      </div>
      <p className="muted">
        Paste the owner brief, a Home/Overview or Project Progress brief, or a
        reviewed PBT JSON bundle. The project update preview checks for existing
        records before you approve the private import. Upload source documents
        separately as team-only attachments.
      </p>
      <details>
        <summary>Open import preparation</summary>
        <label className="file-select">
          Load owner brief or private JSON bundle
          <input
            type="file"
            accept=".txt,.md,.json"
            disabled={busy}
            onChange={(e) => readFile(e.target.files?.[0])}
          />
        </label>
        <label>
          Owner brief or reviewed bundle
          <textarea
            rows={8}
            value={text}
            disabled={busy}
            onChange={(e) => {
              setText(e.target.value);
              resetPreview();
            }}
            placeholder="Paste your project brief here. No data is imported by pasting."
          />
        </label>
        <button className="button" onClick={preview} disabled={busy || !text.trim()}>
          Preview draft plan
        </button>
        {reviewBundle && plan && (
          <ReviewedImportPlan
            key={plan.signature}
            bundle={reviewBundle}
            plan={plan}
            busy={busy}
            onApprove={approve}
          />
        )}
        {bundle && (
          <>
            <div className="import-summary">
              <strong>
                {bundle.entries.length} draft records · {bundle.title}
              </strong>
              <ul>
                {bundle.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
            <div className="table-scroll import-preview">
              <table>
                <thead>
                  <tr>
                    <th>Record</th>
                    <th>Section</th>
                    <th>Review / activity state</th>
                    <th>Visibility</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.entries.map((e) => (
                    <tr key={e.import_key}>
                      <td>{e.title}</td>
                      <td>{e.section}</td>
                      <td>
                        {e.details?.progress ? (
                          <ActivityBadge
                            status={e.details.progress.status || "pending"}
                          />
                        ) : (
                          <ReviewBadge state={e.review_state} />
                        )}
                      </td>
                      <td>Team-only draft</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              className="button primary"
              disabled={busy}
              onClick={importDrafts}
            >
              <Upload size={15} />
              {busy
                ? "Importing…"
                : `Import ${bundle.entries.length} team-only drafts`}
            </button>
            <p className="muted">
              Stable import keys prevent duplicates. Reruns do not overwrite
              edits or restore deleted imported entries. Publication requires a
              separate editorial decision.
            </p>
          </>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {result && (
          <p className="verification-success" role="status">
            {result}
          </p>
        )}
      </details>
    </section>
  );
}
