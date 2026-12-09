import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { sd1AsOf, sd1ImportRecords } from "../lib/senior-design";
import { validateReviewBundle, type ReviewImportBundle } from "../lib/review-import";

const output = resolve(process.argv[2] || "private-imports");
mkdirSync(output, { recursive: true });
const publishedFields = ["summary", "body", "review_state", "provenance"];
const bundle: ReviewImportBundle = {
  format: "pbt-private-drafts-v2",
  revision: "sdi-2026-12",
  title: "Senior Design I · December 2026 portfolio update",
  source_date: sd1AsOf,
  warnings: [
    "New records start as team-only drafts. Staged updates preserve the existing audience and require explicit application or publication.",
    "The bundle excludes team video and profile records, uploaded image selections, and the source presentation.",
    "Earlier 20-kip analyses remain historical; validate hardware and the updated 25-kip design target during Senior Design II.",
  ],
  entries: sd1ImportRecords.map(({
    // The local ID and timestamp identify the demonstration view only.
    id: _id,
    updated_at: _timestamp,
    ...record
  }) => {
    const key = record.import_key;
    const details = { ...record.details, sd1_key: key };
    const update_fields = [...publishedFields, "details.sd1_key"];
    if (record.sources.length) update_fields.push("sources");
    if (details.stage) update_fields.push("details.stage");
    if (details.objectives) update_fields.push("details.objectives");
    if (details.presentation?.why_intro) update_fields.push("details.presentation.why_intro");
    if (details.presentation?.why_cards) update_fields.push("details.presentation.why_cards");
    if (details.rows) update_fields.push("details.rows");
    if (details.calculation) update_fields.push("details.calculation");
    if (details.event_date) update_fields.push("details.event_date");
    if (details.progress) {
      for (const field of [
        "as_of", "term", "objective", "focus", "next_milestone", "accomplishments", "tasks",
      ] as const) {
        if (details.progress[field] !== undefined) update_fields.push(`details.progress.${field}`);
      }
      if (details.progress.type === "summary") update_fields.push("details.progress.status");
    }
    return {
      ...record,
      status: "draft",
      visibility: "team",
      demo: false,
      details,
      update_fields,
    };
  }),
};

validateReviewBundle(bundle);
const json = JSON.stringify(bundle, null, 2) + "\n";
writeFileSync(resolve(output, "PBT-SDI-content-review.json"), json, { mode: 0o600 });
writeFileSync(resolve(output, "PBT-SDI-content-review.txt"), json, { mode: 0o600 });
console.log(`Validated ${bundle.entries.length} private review records. Saved JSON and paste-ready text in ${output}.`);
