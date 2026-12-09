export type PresentationAsset = {
  file: string;
  caption: string;
  category: string;
  citation: string;
  entry_key?: string;
};

export function parsePresentationAssets(text: string) {
  const value = JSON.parse(text);
  if (!Array.isArray(value?.images) || !value.images.length || value.images.length > 150)
    throw new Error("Choose an image manifest containing 1–150 figures.");
  const assets = new Map<string, PresentationAsset>();
  for (const item of value.images) {
    if (
      !item ||
      typeof item.file !== "string" ||
      !/^[a-z\d][a-z\d._-]{0,180}\.(png|jpg|jpeg|webp)$/i.test(item.file) ||
      assets.has(item.file) ||
      ![item.caption, item.category, item.citation].every(
        (field) => typeof field === "string" && field.trim().length > 0 && field.length <= 1200,
      ) ||
      (item.entry_key !== undefined &&
        (typeof item.entry_key !== "string" || !/^pbt:[a-z\d:_-]{1,150}$/.test(item.entry_key)))
    )
      throw new Error("Each manifest figure needs a unique image filename, caption, category, citation, and a valid optional entry key.");
    assets.set(item.file, {
      file: item.file,
      caption: item.caption,
      category: item.category,
      citation: item.citation,
      entry_key: item.entry_key,
    });
  }
  return assets;
}
