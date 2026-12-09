import { validateBundle, type ImportBundle, type ImportItem } from "./project-content";

export type ReviewImportItem = ImportItem & { update_fields?: string[] };
export type ReviewImportBundle = Omit<ImportBundle, "format" | "entries"> & {
  format: "pbt-private-drafts-v2";
  revision: string;
  entries: ReviewImportItem[];
};

const editablePaths = /^(title|summary|body|review_state|provenance|sources|specs\.(rpm|speed|load|footprint)|details\.(stage|objectives|rows|functions|options|decisions|event_date|event_end_date|calculation|sd1_key|presentation\.(why_intro|why_cards|bogie_caption|bogie_note)|progress\.(status|term|as_of|objective|focus|next_milestone|accomplishments|activities|challenges|tasks)))$/;

export function validateReviewBundle(value: unknown): asserts value is ReviewImportBundle {
  const bundle = value as ReviewImportBundle;
  if (
    bundle?.format !== "pbt-private-drafts-v2" ||
    typeof bundle.revision !== "string" ||
    !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(bundle.revision)
  ) {
    throw new Error("Use a PBT review bundle with a stable revision identifier.");
  }

  validateBundle({ ...bundle, format: "pbt-private-drafts-v1" });
  for (const entry of bundle.entries) {
    if (entry.details?.sd1_key !== undefined && entry.details.sd1_key !== entry.import_key) {
      throw new Error(`Structured content identity must match the import key for ${entry.title}.`);
    }
    const fields = entry.update_fields ?? [];
    if (!Array.isArray(fields) || new Set(fields).size !== fields.length) {
      throw new Error(`Choose unique update fields for ${entry.title}.`);
    }
    for (const field of fields) {
      if (typeof field !== "string" || !editablePaths.test(field)) {
        throw new Error(`Unsupported update field for ${entry.title}: ${field}`);
      }
      const value = field.split(".").reduce<unknown>((object, key) =>
        object && typeof object === "object" ? (object as Record<string, unknown>)[key] : undefined,
        entry,
      );
      if (value == null) throw new Error(`Missing update field for ${entry.title}: ${field}`);
    }
  }
}

export type ReviewPlanItem = {
  key: string;
  title: string;
  entry_id?: string;
  target_title?: string;
  visibility?: "team" | "public";
  status?: "draft" | "published";
  action: "create" | "update" | "pending" | "applied" | "unchanged" | "deleted" | "conflict" | "ambiguous";
  reason?: string;
  before?: Record<string, unknown>;
  patch?: Record<string, unknown>;
};

export type ReviewPlan = {
  items: ReviewPlanItem[];
  signature: string;
  created: number;
  staged: number;
  applied: number;
};
