import assert from "node:assert/strict";
import { test } from "node:test";
import type { Entry } from "../lib/data";
import { designTopics } from "../lib/project-content";
import { sd1Content, sd1ImportRecords, sd1SectionEntries } from "../lib/senior-design";

test("the portfolio covers the updated design, distinct loads, and the full planned roadmap", () => {
  const content = sd1Content([]);
  assert.deepEqual(
    content.specifications.details?.rows?.slice(0, 4).map((row) => row.value),
    ["160 km/h", "25 kips", "18.74 kips", "928 RPM"],
  );
  assert.equal(content.recent.details?.event_date, "2026-12-07");
  assert.equal(content.timeline.length, 4);
  assert.equal(content.profiles.length, 9);
  assert.deepEqual(content.designTopics.map((entry) => entry.category), designTopics);
  assert.equal(content.roadmap.length, 6);
  assert.ok(content.roadmap.every((entry) => entry.details?.progress?.status === "planned"));
  assert.ok(sd1ImportRecords.every((entry) => entry.provenance?.length));
  assert.ok(sd1ImportRecords.every((entry) => entry.section !== "team" && entry.section !== "introduction-video"));
});

test("both portfolio surfaces use published editorial content without exposing drafts", () => {
  const defaults = sd1Content([]);
  const home: Entry = {
    ...defaults.introduction,
    id: "existing-home",
    demo: false,
    summary: "Approved introduction",
    details: { presentation: { kind: "home", hero_image_id: "home-image" } },
  };
  const overview: Entry = {
    ...home,
    id: "existing-overview",
    summary: "Earlier introduction",
    details: { presentation: { kind: "overview", gallery_image_ids: ["overview-image"] } },
  };
  const draft: Entry = {
    ...home,
    id: "private-home",
    status: "draft",
    summary: "Unpublished introduction",
  };
  const { introduction } = sd1Content([draft, overview, home]);
  assert.equal(introduction.id, home.id);
  assert.equal(introduction.summary, home.summary);
  assert.equal(introduction.details?.presentation?.hero_image_id, "home-image");
  assert.deepEqual(introduction.details?.presentation?.gallery_image_ids, ["overview-image"]);
  assert.equal(introduction.details?.objectives?.length, 7);
});

test("published SDI records keep their associations when retitled, while draft edits stay private", () => {
  const specs = sd1ImportRecords.find((entry) => entry.id === "sd1-specifications")!;
  const current: Entry = {
    ...specs,
    id: "database-specifications",
    demo: false,
    title: "Engineering operating targets",
    details: { ...specs.details, sd1_key: specs.import_key },
  };
  const draft: Entry = { ...current, id: "draft-specifications", status: "draft" };
  assert.equal(sd1Content([draft, current]).specifications.id, current.id);
  assert.equal(sd1Content([draft]).specifications.id, specs.id);
  assert.equal(sd1SectionEntries([current], "engineering")[0].id, current.id);
});

test("an existing published profile replaces the neutral fallback and retains photo selection", () => {
  const { profiles } = sd1Content([]);
  const existing = profiles.find((entry) => entry.title === "Dr. Noe Vargas")!;
  const published: Entry = {
    ...existing,
    id: "updated-profile",
    demo: false,
    title: "Dr. Noé Vargas",
    details: { profile: { group: "advisor", role: "Course Instructor", photo_id: "existing-photo" } },
  };
  const result = sd1Content([published]).profiles;
  assert.equal(result.length, profiles.length);
  assert.equal(result.find((entry) => entry.id === published.id)?.details?.profile?.photo_id, "existing-photo");
});
