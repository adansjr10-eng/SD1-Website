"use client";

import { useState } from "react";
import type { ReviewImportBundle, ReviewPlan } from "@/lib/review-import";

const actionLabels = {
  create: "Create team-only draft",
  update: "Stage update to existing record",
  pending: "Staged privately",
  applied: "Completed",
  unchanged: "No changes",
  deleted: "Previously deleted",
  conflict: "Needs review",
  ambiguous: "Needs review",
};

function valueText(value: unknown) {
  if (value == null) return "No current value";
  if (typeof value === "string") return value || "Empty text";
  return JSON.stringify(value, null, 2);
}

export default function ReviewedImportPlan({
  bundle,
  plan,
  busy,
  onApprove,
}: {
  bundle: ReviewImportBundle;
  plan: ReviewPlan;
  busy: boolean;
  onApprove: (operation: "stage" | "apply" | "publish") => Promise<void>;
}) {
  const [confirmPublication, setConfirmPublication] = useState(false);
  const canStage = plan.items.some((item) => item.action === "create" || item.action === "update");
  const pending = plan.items.filter((item) => item.action === "pending");
  const publicCount = pending.filter((item) => item.status === "published" && item.visibility === "public").length;
  const teamCount = pending.filter((item) => item.status === "published" && item.visibility === "team").length;
  const draftCount = pending.filter((item) => item.status === "draft").length;
  const publicationCount = publicCount + teamCount;

  return (
    <>
      <div className="import-summary">
        <strong>{bundle.title}</strong>
        {bundle.warnings.length > 0 && (
          <ul>{bundle.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
        )}
      </div>
      <div className="table-scroll import-preview">
        <table>
          <thead>
            <tr><th>Record and proposed content</th><th>Import plan</th></tr>
          </thead>
          <tbody>
            {plan.items.map((item, index) => (
              <tr key={item.key}>
                <td>
                  <strong>{item.title}</strong>
                  {item.target_title && item.title !== item.target_title && (
                    <p>Existing record · {item.target_title}</p>
                  )}
                  {item.patch && (
                    <details>
                      <summary>Review field changes</summary>
                      <dl>
                        {Object.entries(item.patch).map(([field, proposed]) => (
                          <div key={field}>
                            <dt><strong>{field}</strong></dt>
                            <dd><strong>Current</strong><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{valueText(item.before?.[field])}</pre></dd>
                            <dd><strong>Proposed</strong><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{valueText(proposed)}</pre></dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  )}
                  {item.action === "create" && (
                    <details>
                      <summary>Read proposed draft</summary>
                      <p>{bundle.entries[index].summary}</p>
                      <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{bundle.entries[index].body}</pre>
                      <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{valueText(bundle.entries[index].details)}</pre>
                      <ul>{bundle.entries[index].provenance?.map((source, index) => (
                        <li key={index}>{source.document} · {source.locator}</li>
                      ))}</ul>
                    </details>
                  )}
                </td>
                <td>
                  <strong>{actionLabels[item.action]}</strong>
                  {item.status && <p>{item.visibility === "public" ? "Public" : "Team-only"} {item.status}</p>}
                  {item.reason && <p>{item.reason}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {canStage && (
        <button className="button primary" disabled={busy} onClick={() => onApprove("stage")}>
          Approve private import
        </button>
      )}
      {draftCount > 0 && (
        <button className="button" disabled={busy} onClick={() => onApprove("apply")}>
          Apply {draftCount} staged draft {draftCount === 1 ? "update" : "updates"}
        </button>
      )}
      {publicationCount > 0 && (
        <fieldset>
          <legend>Publish staged updates to existing records</legend>
          <p>
            These edits take effect immediately for {publicCount > 0 ? `${publicCount} public` : ""}
            {publicCount > 0 && teamCount > 0 ? " and " : ""}
            {teamCount > 0 ? `${teamCount} team-only` : ""} published records.
          </p>
          <label>
            <input type="checkbox" checked={confirmPublication} disabled={busy}
              onChange={(event) => setConfirmPublication(event.target.checked)} />
            I approve publication of these changes to the existing audience.
          </label>
          <button className="button primary" disabled={busy || !confirmPublication} onClick={() => onApprove("publish")}>
            Publish {publicationCount} staged {publicationCount === 1 ? "update" : "updates"}
          </button>
        </fieldset>
      )}
    </>
  );
}
