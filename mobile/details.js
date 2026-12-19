// Pure formatting shared by previews and tests. Missing data stays missing.
export function detailRows(item) {
  const p =
    item.generationParams && typeof item.generationParams === "object"
      ? item.generationParams
      : {};
  const date = item.createdAt && new Date(item.createdAt);
  return [
    ["Model", p.model || item.modelId || item.userModel?.name],
    ["Aspect ratio", p.aspectRatio || item.aspectRatio],
    ["Steps", p.steps],
    ["Seed", p.seed],
    ["Style", p.style],
    ["Resolution", p.resolution || item.resolution],
    [
      "Dimensions",
      item.width && item.height
        ? item.width + " × " + item.height + " px"
        : null,
    ],
    ["Duration", item.duration != null ? item.duration + "s" : null],
    ["FPS", item.fps],
    ["Motion level", item.motionLevel ?? p.motionLevel],
    [
      "File size",
      item.fileSize != null
        ? (item.fileSize / 1048576).toFixed(2) + " MB"
        : null,
    ],
    [
      "Generation time",
      item.generationDuration != null
        ? (item.generationDuration / 1000).toFixed(1) + "s"
        : null,
    ],
    ["Created", date && !isNaN(date.getTime()) ? date.toLocaleString() : null],
    ["Credits used", item.creditsUsed],
    ["Status", item.status],
    ["Negative prompt", p.negativePrompt],
  ].filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );
}
