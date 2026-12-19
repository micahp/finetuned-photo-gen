import { readFileSync, writeFileSync } from "node:fs";
import { PRICING_PLANS } from "../src/lib/stripe/pricing.ts";
import { VIDEO_MODELS } from "../src/lib/video-models.ts";
const source = readFileSync(
  new URL("../src/lib/together-ai.ts", import.meta.url),
  "utf8",
);
const models = source
  .split("getAvailableModels(): BaseImageModel[] {")[1]
  .split("  // Helper method")[0];
const images = Array.from(
  models.matchAll(/id: '([^']+)',\s*name: '([^']+)'/g),
  ([, id, name]) => ({ id, name }),
).filter((m) => !m.id.endsWith("/edit"));
writeFileSync(
  new URL("./catalog.json", import.meta.url),
  JSON.stringify(
    {
      images,
      plans: PRICING_PLANS.map(
        ({ id, name, description, price, credits, maxModels, features }) => ({
          id,
          name,
          description,
          price,
          credits,
          maxModels,
          features,
        }),
      ),
      video: VIDEO_MODELS.filter(
        (m) => !m.deprecated && !m.id.includes("reference"),
      ),
      advanced: JSON.parse(
        readFileSync(
          new URL("../src/data/fal_input_groups.json", import.meta.url),
          "utf8",
        ),
      ),
    },
    null,
    2,
  ) + "\n",
);
