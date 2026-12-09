import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { validateReviewBundle, type ReviewImportBundle, type ReviewPlan } from "../lib/review-import";

const homeId = "33333333-3333-4333-8333-333333333333";
const milestoneId = "44444444-4444-4444-8444-444444444444";
const heroId = "88888888-8888-4888-8888-888888888888";
const resourceId = "99999999-9999-4999-8999-999999999999";
const revision = "sdi-2026-12";
const homeItem = {
  import_key: "pbt:presentation:home",
  title: "Project Home",
  kind: "project",
  section: "home",
  summary: "Updated project introduction",
  body: "Updated Home description",
  organization: "",
  category: "",
  tags: [],
  sources: [],
  specs: {},
  status: "draft",
  visibility: "team",
  review_state: "preliminary",
  demo: false,
  provenance: [{ document: "Owner update", date: "2026-12-08", locator: "Home" }],
  details: {
    sd1_key: "pbt:presentation:home",
    presentation: { kind: "home", why_intro: "New motivation" },
  },
  update_fields: ["body", "details.sd1_key", "details.presentation.why_intro"],
} satisfies ReviewImportBundle["entries"][number];
const milestoneItem = {
  ...homeItem,
  import_key: "pbt:progress:milestone:2026-12-07",
  title: "Passenger bearings received",
  kind: "update",
  section: "progress",
  details: { event_date: "2026-12-07", progress: { type: "milestone" } },
  update_fields: ["summary"],
} satisfies ReviewImportBundle["entries"][number];
const designItem = {
  ...homeItem,
  import_key: "pbt:sdi:cylinder",
  title: "Hydraulic cylinder sizing",
  kind: "research",
  section: "calculations",
  details: { rows: [{ label: "Target pressure", value: "650 psi (ideal)", state: "preliminary" }] },
  update_fields: [],
} satisfies ReviewImportBundle["entries"][number];
const bundle: ReviewImportBundle = {
  format: "pbt-private-drafts-v2",
  title: "Senior Design I review",
  revision,
  source_date: "2026-12-08",
  entries: [homeItem, milestoneItem, designItem],
  warnings: [],
};

test("review bundle validation restricts updates to selected editorial fields", () => {
  validateReviewBundle(bundle);
  for (const field of [
    "status",
    "visibility",
    "details",
    "details.presentation",
    "details.presentation.hero_image_id",
    "details.team_video",
    "details.profile",
    "details.progress.archived",
  ]) {
    assert.throws(() => validateReviewBundle({
      ...bundle,
      entries: [{ ...homeItem, update_fields: [field] }],
    }), /Unsupported update field/);
  }
  assert.throws(() => validateReviewBundle({
    ...bundle,
    entries: [{ ...homeItem, update_fields: ["details.objectives"] }],
  }), /Missing update field/);
});

test("private review stages stable updates, preserves live content and media, and rejects stale publication", async () => {
  const db = new PGlite();
  const admin = "11111111-1111-4111-8111-111111111111";
  const viewer = "22222222-2222-4222-8222-222222222222";
  const setRole = async (role: "anon" | "authenticated", subject = "") => {
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [subject]);
    await db.exec(role === "anon" ? "set role anon" : "set role authenticated");
  };
  const review = async (
    operation = "preview",
    signature?: string,
    entries = bundle.entries,
    proposalRevision = revision,
  ) => (await db.query<{ result: ReviewPlan }>(
    "select public.review_project_drafts($1, $2, $3, $4) result",
    [JSON.stringify(entries), proposalRevision, operation, signature ?? null],
  )).rows[0].result;
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create schema storage;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
      alter table storage.objects enable row level security;
      grant usage on schema public,auth,storage to anon,authenticated;
      grant select,insert,update,delete on storage.objects to anon,authenticated;
      grant execute on function auth.uid() to anon,authenticated;
    `);
    for (const script of [
      "supabase/schema.sql",
      "supabase/migrations/202610_project_content.sql",
      "supabase/migrations/202612_sdi_review_import.sql",
      "supabase/migrations/202612_sdi_review_import.sql",
    ]) {
      await db.exec(readFileSync(script, "utf8").replace("create extension if not exists pgcrypto;", ""));
    }
    await db.query("insert into auth.users values ($1), ($2)", [admin, viewer]);
    await db.query("insert into members values ($1, 'admin'), ($2, 'viewer')", [admin, viewer]);
    await db.query(
      `insert into entries(id, kind, section, title, status, visibility, body, details)
       values ($1, 'project', 'home', 'Admin selected title', 'published', 'public', 'Old live copy', $2),
              ($3, 'update', 'progress', 'Manually created bearing milestone', 'draft', 'team', 'Admin draft notes', $4)`,
      [homeId, JSON.stringify({
        presentation: { kind: "home", hero_image_id: heroId, gallery_image_ids: [resourceId] },
        team_video: { youtube_url: "https://www.youtube.com/watch?v=example" },
      }), milestoneId, JSON.stringify({
        event_date: "2026-12-07",
        progress: { type: "milestone", accomplishments: ["Existing accomplishment"] },
      })],
    );
    await db.query(
      "insert into resources(id, entry_id, name, path, mime, size) values($1, $2, 'Admin image', $3, 'image/png', 5)",
      [heroId, homeId, `${heroId}/admin.png`],
    );

    await setRole("anon");
    await assert.rejects(review(), /permission denied/);
    await setRole("authenticated", viewer);
    await assert.rejects(review(), /Editor or admin membership/);

    await setRole("authenticated", admin);
    const initial = await review();
    assert.deepEqual(initial.items.map((item) => item.action), ["update", "update", "create"]);
    assert.equal(initial.items[0].entry_id, homeId);
    assert.equal(initial.items[1].entry_id, milestoneId);
    assert.equal(initial.items[0].before?.body, "Old live copy");
    assert.equal(initial.items[0].patch?.body, homeItem.body);
    assert.equal((await db.query("select * from content_import_items")).rows.length, 0);
    await assert.rejects(review("stage", "bad signature"), /review plan has changed/i);
    const staged = await review("stage", initial.signature);
    assert.equal(staged.staged, 2);
    assert.equal(staged.created, 1);
    assert.deepEqual(staged.items.map((item) => item.action), ["pending", "pending", "applied"]);

    await setRole("anon");
    assert.deepEqual((await db.query("select title, body from entries")).rows, [{
      title: "Admin selected title", body: "Old live copy",
    }]);
    await setRole("authenticated", viewer);
    assert.equal((await db.query("select * from content_import_items")).rows.length, 0);

    await setRole("authenticated", admin);
    const appliedDraft = await review("apply", staged.signature);
    assert.equal(appliedDraft.applied, 1);
    assert.deepEqual((await db.query("select status, visibility, summary, body from entries where id=$1", [milestoneId])).rows, [{
      status: "draft", visibility: "team", summary: milestoneItem.summary, body: "Admin draft notes",
    }]);
    await db.query("update entries set summary = 'Unrelated editor change' where id=$1", [homeId]);
    const published = await review("publish", appliedDraft.signature);
    assert.equal(published.applied, 1);
    const home = (await db.query<{ body: string; summary: string; details: typeof homeItem.details & {
      presentation: { hero_image_id: string; gallery_image_ids: string[] };
      team_video: { youtube_url: string };
    } }>("select body, summary, details from entries where id=$1", [homeId])).rows[0];
    assert.equal(home.body, homeItem.body);
    assert.equal(home.summary, "Unrelated editor change");
    assert.equal(home.details.presentation.hero_image_id, heroId);
    assert.deepEqual(home.details.presentation.gallery_image_ids, [resourceId]);
    assert.equal(home.details.presentation.why_intro, "New motivation");
    assert.equal(home.details.team_video.youtube_url, "https://www.youtube.com/watch?v=example");
    assert.equal((await db.query("select * from resources where entry_id=$1", [homeId])).rows.length, 1);
    assert.equal((await db.query("select id from entries where section='home'")).rows.length, 1);

    const repeated = await review("stage", published.signature);
    assert.equal(repeated.created + repeated.staged, 0);
    const nextItem = { ...homeItem, body: "Next editorial version" };
    const nextRevision = "sdi-test-next-revision";
    const nextPlan = await review("preview", undefined, [nextItem], nextRevision);
    const nextStage = await review("stage", nextPlan.signature, [nextItem], nextRevision);
    await db.query("update entries set body='Concurrent edit' where id=$1", [homeId]);
    await assert.rejects(review("publish", nextStage.signature, [nextItem], nextRevision), /review plan has changed/i);
    const conflict = await review("preview", undefined, [nextItem], nextRevision);
    assert.equal(conflict.items[0].action, "conflict");
    await assert.rejects(review("preview", undefined, [{
      ...homeItem,
      update_fields: ["details.presentation.gallery_image_ids"],
    }]), /Invalid, duplicate, or missing update field/);
    await db.query("delete from entries where title=$1", [designItem.title]);
    const deleted = await review();
    assert.equal(deleted.items[2].action, "deleted");
  } finally {
    await db.close();
  }
});
