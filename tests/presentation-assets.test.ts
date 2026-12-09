import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePresentationAssets } from "../lib/presentation-assets";

test("presentation asset metadata identifies figures without granting reuse or publication", () => {
  const image = {
    file: "20-current-cad.png",
    caption: "Isometric view of the preliminary assembly",
    category: "Current CAD assembly",
    citation: "Sixth Gear, SD I review, slide 20",
    entry_key: "pbt:sd1:design",
  };
  assert.deepEqual(
    parsePresentationAssets(JSON.stringify({
      images: [{ ...image, rights: "team-owned", visibility: "public", status: "published" }],
    })).get(image.file),
    image,
  );
  assert.throws(() => parsePresentationAssets(JSON.stringify({ images: [image, image] })));
  for (const invalid of [
    { ...image, file: "../figure.png" },
    { ...image, file: "deck.pptx" },
    { ...image, citation: "" },
    { ...image, entry_key: "short-name" },
  ])
    assert.throws(() => parsePresentationAssets(JSON.stringify({ images: [invalid] })));
});
