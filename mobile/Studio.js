import { useTheme } from "./ui";
import React, { useState, useRef, useEffect } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  T,
  Icon,
  Circle,
  Button,
  Field,
  Tap,
  Choices,
  Rail,
  Page,
  s,
  accent,
  gray,
  ink,
} from "./ui";
import catalog from "./catalog.json";
import { looks, tools } from "./templates";
import { api, appendPhoto, absolute } from "./api";
import { jpeg, pick, share } from "./media";

export const engines = Object.fromEntries(
  catalog.images.map((m) => [
    m.id.endsWith("schnell-Free") ? "FLUX Schnell" : m.name,
    m.id,
  ]),
);
const styles = [
  "none",
  "photorealistic",
  "cinematic",
  "portrait",
  "artistic",
  "digital_art",
  "vintage",
  "minimalist",
];
function availableVideo(photo) {
  return catalog.video.filter(
    (m) => m.mode === (photo ? "image-to-video" : "text-to-video"),
  );
}
function selectedVideo(d) {
  const options = availableVideo(d.photo);
  return (
    options.find((m) => m.id === d.videoModel) ||
    options.find(
      (m) => m.id === "seedance-lite-" + (d.photo ? "image" : "text"),
    ) ||
    options[0]
  );
}
function durations(m) {
  return (
    m.durationOptions ||
    Array.from({ length: m.maxDuration - 2 }, (_, i) => i + 3)
  )
    .filter((n) => n >= 3 && n <= 30)
    .map((n) => n + "s");
}
function videoSettings(d) {
  const m = selectedVideo(d);
  const opts = durations(m);
  return {
    m,
    seconds: opts.includes(d.seconds) ? d.seconds : opts[0],
    ratio: m.supportedAspectRatios.includes(d.ratio)
      ? d.ratio
      : m.supportedAspectRatios[0],
  };
}
export const initial = {
  mode: "Generate",
  prompt: "",
  photo: null,
  ratio: "1:1",
  seconds: "5s",
  engine: "FLUX Schnell",
  videoModel: "seedance-lite-text",
  style: "none",
  steps: "4",
  seed: "",
  fps: "24",
  motion: "5",
  advanced: {},
  custom: null,
};
function Artwork({ item, onPress, style, hero }) {
  const { s } = useTheme();

  const [title, category, source] = item;
  return (
    <Tap
      accessibilityLabel={title}
      onPress={onPress}
      style={[
        {
          borderRadius: hero ? 30 : 22,
          overflow: "hidden",
          backgroundColor: "#272432",
        },
        style,
      ]}
    >
      <Image
        source={source}
        style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]}
      />
      <LinearGradient
        colors={["transparent", "#07051320", "#090714ec"]}
        locations={[0, 0.45, 1]}
        style={[
          StyleSheet.absoluteFill,
          { justifyContent: "flex-end", padding: hero ? 22 : 14 },
        ]}
      >
        {hero && (
          <T
            bold
            style={{
              fontSize: 11,
              letterSpacing: 2,
              color: "#e0d3ff",
              marginBottom: 5,
            }}
          >
            {category.toUpperCase()}
          </T>
        )}
        <View style={s.spread}>
          <T
            bold
            style={[
              s.fill,
              { color: "white" },
              hero ? { fontSize: 30, letterSpacing: -1 } : { fontSize: 16 },
            ]}
          >
            {title}
          </T>
          <Icon
            name={
              category === "Video"
                ? "play-circle-outline"
                : "arrow-up-circle-outline"
            }
            size={hero ? 30 : 20}
            color="white"
          />
        </View>
      </LinearGradient>
    </Tap>
  );
}
export function Explorer({ remix }) {
  const { s } = useTheme();

  const [cat, set] = useState("All"),
    [query, search] = useState("");
  const items = looks.filter(
    (x) =>
      (cat === "All" || x[1] === cat) &&
      x.join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <Page>
      <Field
        label="Search looks and prompts"
        value={query}
        onChangeText={search}
      />
      <Choices
        values={["All", ...new Set(looks.map((x) => x[1]))]}
        value={cat}
        change={set}
      />
      <View style={[s.wrap, { justifyContent: "space-between", rowGap: 12 }]}>
        {items.map((x, i) => (
          <Artwork
            key={x[0]}
            item={x}
            style={{
              width: i % 3 === 0 ? "100%" : "48%",
              aspectRatio: i % 3 === 0 ? 1.65 : 0.85,
            }}
            onPress={() => remix(x)}
          />
        ))}
        {!items.length && <T muted>No looks found. Try another search.</T>}
      </View>
    </Page>
  );
}
export function Options({ draft: d, patch, go, back }) {
  const { s } = useTheme();
  const video = d.mode === "Video",
    edit = d.mode === "Edit";
  const { m, seconds, ratio } = videoSettings(d);
  const adv = new Set(catalog.advanced[m.id]?.advanced || []);
  const resolutions = Object.keys(
    m.resolutionPricing || m.resolutionMultipliers || {},
  );
  const setAdv = (key, value) =>
    patch({ advanced: { ...d.advanced, [key]: value } });
  return (
    <Page>
      {video ? (
        <>
          <T bold>Video model</T>
          {availableVideo(d.photo).map((option) => (
            <Tap
              key={option.id}
              style={s.panel}
              onPress={() =>
                patch({
                  videoModel: option.id,
                  advanced: {},
                  ratio: option.supportedAspectRatios.includes(d.ratio)
                    ? d.ratio
                    : option.supportedAspectRatios[0],
                  seconds: durations(option).includes(d.seconds)
                    ? d.seconds
                    : durations(option)[0],
                  fps: String(option.defaultParams.fps),
                  motion: String(option.defaultParams.motionLevel),
                })
              }
            >
              <T bold>
                {option.name}
                {m.id === option.id ? " ✓" : ""}
              </T>
              <T muted>
                {option.costPerSecond} credits/sec ·{" "}
                {option.audioMode === "always"
                  ? "Audio included"
                  : option.audioMode === "optional"
                    ? "Audio supported"
                    : "No audio"}
              </T>
            </Tap>
          ))}
        </>
      ) : (
        !edit && (
          <>
            <T bold>Model</T>
            <Choices
              values={Object.keys(engines)}
              value={d.custom ? "" : d.engine}
              change={(engine) =>
                patch({
                  engine,
                  custom: null,
                  steps: engine === "FLUX Schnell" ? "4" : "28",
                })
              }
            />
            <Button
              label={
                d.custom ? "Using " + d.custom.name : "Choose a trained model"
              }
              onPress={() => go("Models")}
            />
            <T bold>Style</T>
            <Choices
              values={styles}
              value={d.style}
              change={(style) => patch({ style })}
            />
            <Field
              label="Steps"
              value={d.steps}
              onChangeText={(steps) => patch({ steps })}
              keyboardType="numeric"
            />
          </>
        )
      )}
      {!edit && (
        <>
          <T bold>Aspect ratio</T>
          <Choices
            values={
              video
                ? m.supportedAspectRatios
                : ["1:1", "9:16", "16:9", "3:4", "4:3"]
            }
            value={video ? ratio : d.ratio}
            change={(ratio) => patch({ ratio })}
          />
        </>
      )}
      {video && (
        <>
          <T bold>Duration</T>
          <Choices
            values={durations(m)}
            value={seconds}
            change={(seconds) => patch({ seconds })}
          />
          <T bold>FPS</T>
          <Choices
            values={["12", "16", "24", "30"]}
            value={d.fps}
            change={(fps) => patch({ fps })}
          />
          <T bold>Motion level</T>
          <Choices
            values={["1", "3", "5", "7", "10"]}
            value={d.motion}
            change={(motion) => patch({ motion })}
          />
          {resolutions.length > 0 && (
            <>
              <T bold>Resolution</T>
              <Choices
                values={["Default", ...resolutions]}
                value={d.advanced.resolution || "Default"}
                change={(v) => setAdv("resolution", v === "Default" ? "" : v)}
              />
            </>
          )}
          {["negative_prompt", "effects", "first_frame", "last_frame"]
            .filter((k) => adv.has(k))
            .map((k) => {
              const key = {
                negative_prompt: "negativePrompt",
                effects: "effects",
                first_frame: "firstFrame",
                last_frame: "lastFrame",
              }[k];
              return (
                <Field
                  key={k}
                  label={k.replaceAll("_", " ")}
                  value={d.advanced[key] || ""}
                  onChangeText={(v) => setAdv(key, v)}
                />
              );
            })}
          {[
            ["enhance_prompt", "enhancePrompt"],
            ["extend", "extend"],
          ]
            .filter(([k]) => adv.has(k))
            .map(([k, key]) => (
              <Button
                key={k}
                label={
                  k.replaceAll("_", " ") +
                  ": " +
                  (d.advanced[key] === "true" ? "On" : "Off")
                }
                onPress={() =>
                  setAdv(key, d.advanced[key] === "true" ? "false" : "true")
                }
              />
            ))}
        </>
      )}
      <T bold>Seed (optional)</T>
      <Field
        label="Random seed"
        value={d.seed}
        onChangeText={(seed) => patch({ seed })}
        keyboardType="numeric"
      />
      <Button
        label="Randomize seed"
        onPress={() =>
          patch({ seed: String(Math.floor(Math.random() * 1000000)) })
        }
      />
      <Button primary label="Done" onPress={back} />
    </Page>
  );
}
export function Studio({
  draft: d,
  patch,
  go,
  run,
  user,
  refresh,
  version,
  busy,
}) {
  const { s, accent, ink, gray, colors } = useTheme();

  const { width, height } = useWindowDimensions(),
    card = Math.min(width - 52, 490);
  const [cat, filter] = useState("Featured"),
    [history, save] = useState([]);
  const rail = useRef(null);
  const [free, setFree] = useState(null);
  useEffect(() => {
    let active = true;
    if (user)
      api("free-generation/remaining")
        .then((r) => {
          if (active) setFree(r.remaining);
        })
        .catch(() => {});
    else setFree(null);
    return () => {
      active = false;
    };
  }, [user, version]);
  const config = videoSettings(d);

  const video = d.mode === "Video",
    edit = d.mode === "Edit";
  const categories = ["Featured", "Portraits", "Nature", "Products", "Spaces"];
  const items = looks.filter((x) =>
    video
      ? x[1] === "Video"
      : x[1] !== "Video" && (cat === "Featured" || cat === x[1]),
  );
  function change(mode) {
    if (mode === "Video" && !video) go("Create videos");
    patch({ mode, ratio: mode === "Video" ? "9:16" : "1:1", prompt: "" });
    filter("Featured");
    rail.current?.scrollTo({ x: 0 });
  }
  function select(camera) {
    run(async () => {
      const [a] = await pick(camera);
      if (a) {
        save([]);
        patch({ photo: a, mode: video ? "Video" : "Edit" });
      }
    });
  }
  function alter(action) {
    run(async () => {
      const prev = await jpeg(d.photo);
      const side = Math.min(prev.width, prev.height);
      const step =
        action === "Square"
          ? {
              crop: {
                originX: Math.floor((prev.width - side) / 2),
                originY: Math.floor((prev.height - side) / 2),
                width: side,
                height: side,
              },
            }
          : action === "Flip"
            ? { flip: "horizontal" }
            : { rotate: 90 };
      const photo = await jpeg(prev, [step]);
      save([...history, d.photo]);
      patch({ photo });
    });
  }
  function submit() {
    if (edit && !d.photo) return select(false);
    if (!d.prompt.trim() && !video) return;
    if (!user) return go("Sign in");
    run(async () => {
      const prompt = d.prompt.trim();
      const seed = d.seed.trim() === "" ? undefined : Number(d.seed);
      if (
        seed !== undefined &&
        (!Number.isInteger(seed) || seed < 0 || seed > 4294967295)
      )
        throw Error("Enter a valid nonnegative seed.");
      const steps = Number(d.steps);
      if (
        !video &&
        !edit &&
        (!Number.isInteger(steps) ||
          steps < 1 ||
          steps > (d.engine === "FLUX Schnell" && !d.custom ? 4 : 50))
      )
        throw Error("Enter valid generation steps for this model.");

      let result;
      if (video) {
        const form = new FormData();
        const { m, seconds, ratio } = config;
        const adv = new Set(catalog.advanced[m.id]?.advanced || []);
        const allowed = {
          negativePrompt: "negative_prompt",
          enhancePrompt: "enhance_prompt",
          effects: "effects",
          extend: "extend",
          firstFrame: "first_frame",
          lastFrame: "last_frame",
        };
        const advanced = Object.fromEntries(
          Object.entries(d.advanced).filter(
            ([k, v]) =>
              v !== "" &&
              (k === "resolution"
                ? Object.keys(
                    m.resolutionPricing || m.resolutionMultipliers || {},
                  ).includes(v)
                : adv.has(allowed[k])),
          ),
        );
        for (const [key, value] of Object.entries({
          modelId: m.id,
          prompt,
          duration: parseInt(seconds),
          aspectRatio: ratio,
          fps: Number(d.fps),
          motionLevel: Number(d.motion),
          seed,
          ...advanced,
        }))
          if (value !== undefined) form.append(key, String(value));
        if (d.photo) await appendPhoto(form, "imageFile", await jpeg(d.photo));
        result = (await api("video/generate", form)).video;
      } else if (edit) {
        const imageUrl = /^https:\/\//.test(d.photo.uri)
          ? d.photo.uri
          : "data:image/jpeg;base64," + (await jpeg(d.photo, [], true)).base64;
        result = await api("edit", { imageUrl, prompt, seed });
      } else
        result = (
          await api("generate", {
            prompt,
            aspectRatio: d.ratio,
            steps,
            seed,
            style: d.style,
            modelId: engines[d.engine],
            userModelId: d.custom?.id,
          })
        ).image;
      refresh();
      go("Preview", { ...result, prompt: result.prompt || prompt, video });
    });
  }
  const label = video
    ? config.m.name
    : edit
      ? "Nano Banana"
      : d.custom?.name || d.engine;
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        flexGrow: 1,
        gap: 14,
        paddingHorizontal: 16,
        paddingTop: 6,
        paddingBottom: 10,
      }}
    >
      <View
        style={[
          s.row,
          {
            gap: 3,
            padding: 4,
            borderRadius: 26,
            backgroundColor: colors.segment,
          },
        ]}
      >
        {["Generate", "Edit", "Video"].map((v, i) => (
          <Tap
            key={v}
            accessibilityState={{ selected: v === d.mode }}
            onPress={() => v !== d.mode && change(v)}
            style={[
              s.row,
              s.fill,
              {
                gap: 6,
                borderRadius: 22,
                justifyContent: "center",
                height: 40,
                backgroundColor: v === d.mode ? accent : "transparent",
              },
            ]}
          >
            <Icon
              name={
                ["sparkles-outline", "options-outline", "videocam-outline"][i]
              }
              size={17}
              color={v === d.mode ? ink : gray}
            />
            <T bold style={{ fontSize: 14, color: v === d.mode ? ink : gray }}>
              {v}
            </T>
          </Tap>
        ))}
      </View>
      {edit || (video && d.photo) ? (
        <>
          <View
            style={{
              height: Math.max(200, Math.min(410, height * 0.34)),
              backgroundColor: colors.image,
              borderRadius: 26,
              overflow: "hidden",
              justifyContent: "center",
            }}
          >
            {d.photo ? (
              <>
                <Image
                  resizeMode="contain"
                  style={StyleSheet.absoluteFill}
                  source={{ uri: absolute(d.photo.uri) }}
                />
                <View
                  style={{
                    position: "absolute",
                    right: 10,
                    top: 10,
                    backgroundColor: "#12111ccc",
                    borderRadius: 24,
                  }}
                >
                  <Circle
                    name="close"
                    label="Remove photo"
                    onPress={() => {
                      patch({ photo: null });
                      save([]);
                    }}
                  />
                </View>
              </>
            ) : (
              <Tap
                onPress={() => select(false)}
                style={{ gap: 10, alignItems: "center" }}
              >
                <Icon name="images-outline" size={45} color={accent} />
                <T style={s.title}>Start with a photo</T>
                <T muted>Choose from your library</T>
              </Tap>
            )}
          </View>
          {d.photo && (
            <Rail>
              {["Square", "Rotate", "Flip", "Undo", "Share"].map((a) => (
                <Tap
                  key={a}
                  style={s.pill}
                  disabled={a === "Undo" && !history.length}
                  onPress={() =>
                    a === "Share"
                      ? run(() => share(d.photo.uri))
                      : a === "Undo"
                        ? (patch({ photo: history.at(-1) }),
                          save(history.slice(0, -1)))
                        : alter(a)
                  }
                >
                  <T>{a}</T>
                </Tap>
              ))}
            </Rail>
          )}
          {edit && (
            <Rail>
              {tools.map(([title, icon, prompt]) => (
                <Tap
                  key={title}
                  style={{ alignItems: "center", gap: 6, width: 70 }}
                  onPress={() => patch({ prompt })}
                >
                  <View style={s.circle}>
                    <Icon name={icon} color={accent} />
                  </View>
                  <T style={{ fontSize: 13 }}>{title}</T>
                </Tap>
              ))}
            </Rail>
          )}
        </>
      ) : (
        <>
          {!video && (
            <Rail>
              {categories.map((v) => (
                <Tap
                  key={v}
                  onPress={() => {
                    filter(v);
                    rail.current?.scrollTo({ x: 0 });
                  }}
                  style={{ paddingVertical: 8, paddingHorizontal: 6 }}
                >
                  <T bold style={{ color: cat === v ? colors.text : gray }}>
                    {v}
                  </T>
                </Tap>
              ))}
            </Rail>
          )}
          <View
            style={{
              marginHorizontal: -16,
              height: Math.max(
                230,
                Math.min(490, height * (video ? 0.51 : 0.46)),
              ),
            }}
          >
            <ScrollView
              ref={rail}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={card + 12}
              decelerationRate="fast"
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            >
              {items.map((x) => (
                <Artwork
                  hero
                  key={x[0]}
                  item={x}
                  style={{
                    width:
                      items.length === 1 ? Math.min(490, width - 32) : card,
                  }}
                  onPress={() => patch({ prompt: x[3] })}
                />
              ))}
            </ScrollView>
          </View>
        </>
      )}
      <View style={{ flex: 1 }} />
      <View
        style={[
          s.panel,
          {
            borderRadius: 28,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 12,
            gap: 9,
          },
        ]}
      >
        <Field
          label={
            edit
              ? "What would you change?"
              : video
                ? "Describe your video"
                : "Describe your image"
          }
          multiline
          maxLength={2000}
          value={d.prompt}
          onChangeText={(prompt) => patch({ prompt })}
          style={{
            fontSize: 17,
            color: colors.text,
            minHeight: 52,
            maxHeight: 125,
            padding: 6,
            textAlignVertical: "top",
          }}
        />
        {!edit && (
          <Tap
            onPress={() =>
              user
                ? run(async () => {
                    const r = await api("generate-prompt", {});
                    patch({ prompt: r.prompt });
                  })
                : go("Sign in")
            }
          >
            <T muted>Random prompt ↻</T>
          </Tap>
        )}
        <T muted style={{ fontSize: 12, paddingLeft: 6 }}>
          {video
            ? "Estimated " +
              parseInt(config.seconds) * config.m.costPerSecond +
              " credits"
            : edit
              ? "AI edit · 5 credits"
              : d.engine === "FLUX Schnell" && !d.custom
                ? free === null
                  ? "Free allowance, then 5 credits"
                  : free + " free generations left today"
                : "5 credits per image"}
        </T>
        <View style={s.row}>
          <Circle
            name="add"
            label="Choose photo"
            onPress={() => select(false)}
          />
          <Circle
            name="camera-outline"
            label="Camera"
            onPress={() => select(true)}
          />
          <Tap style={[s.row, s.fill, { gap: 4 }]} onPress={() => go("Format")}>
            <View style={s.fill}>
              <T numberOfLines={1} bold style={{ fontSize: 13 }}>
                {label}
              </T>
              {!edit && (
                <T muted style={{ fontSize: 12 }}>
                  {video ? config.ratio : d.ratio}
                  {video ? " · " + config.seconds : ""}
                </T>
              )}
            </View>
            <Icon name="options-outline" size={17} />
          </Tap>
          <Circle
            primary
            name="arrow-up"
            label="Create"
            disabled={busy || (!d.prompt.trim() && !(video && d.photo))}
            onPress={submit}
          />
        </View>
      </View>
    </ScrollView>
  );
}
