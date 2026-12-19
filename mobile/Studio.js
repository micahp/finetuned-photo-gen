import { useTheme } from "./ui";
import React, { useState, useRef } from "react";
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
import { looks, tools } from "./templates";
import { api, appendPhoto, absolute } from "./api";
import { jpeg, pick, share } from "./media";

export const engines = {
  "FLUX Schnell": "black-forest-labs/FLUX.1-schnell-Free",
  "FLUX 2 Pro": "fal-ai/flux-2-pro",
  "GPT Image 2": "openai/gpt-image-2",
};
export const initial = {
  mode: "Generate",
  prompt: "",
  photo: null,
  ratio: "1:1",
  seconds: "5s",
  engine: "FLUX Schnell",
  videoModel: "Seedance Lite",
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
  const video = d.mode === "Video";
  return (
    <Page>
      <T bold>Model</T>
      {video ? (
        <Choices
          values={["Seedance Lite", "Seedance 2.5"]}
          value={d.videoModel}
          change={(videoModel) => patch({ videoModel })}
        />
      ) : (
        <>
          <Choices
            values={Object.keys(engines)}
            value={d.custom ? "" : d.engine}
            change={(engine) => patch({ engine, custom: null })}
          />
          <Button
            label={
              d.custom ? "Using " + d.custom.name : "Choose a trained model"
            }
            onPress={() => go("Models")}
          />
        </>
      )}
      <T bold>Aspect ratio</T>
      <Choices
        values={
          video
            ? ["9:16", "16:9", "1:1"]
            : ["1:1", "9:16", "16:9", "3:4", "4:3"]
        }
        value={d.ratio}
        change={(ratio) => patch({ ratio })}
      />
      {video && (
        <>
          <T bold>Duration</T>
          <Choices
            values={["5s", "10s"]}
            value={d.seconds}
            change={(seconds) => patch({ seconds })}
          />
        </>
      )}
      <Button primary label="Done" onPress={back} />
    </Page>
  );
}
export function Studio({ draft: d, patch, go, run, user, refresh, busy }) {
  const { s, accent, ink, gray, colors } = useTheme();

  const { width, height } = useWindowDimensions(),
    card = Math.min(width - 52, 490);
  const [cat, filter] = useState("Featured"),
    [history, save] = useState([]);
  const rail = useRef(null);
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
      let result;
      if (video) {
        const form = new FormData();
        const modelId =
          (d.videoModel === "Seedance Lite"
            ? "seedance-lite-"
            : "seedance-2-5-") + (d.photo ? "image" : "text");
        for (const [k, v] of Object.entries({
          modelId,
          prompt,
          duration: parseInt(d.seconds),
          aspectRatio: d.ratio,
          fps: 24,
          motionLevel: 5,
        }))
          form.append(k, String(v));
        if (d.photo) await appendPhoto(form, "imageFile", await jpeg(d.photo));
        result = (await api("video/generate", form)).video;
      } else if (edit) {
        const imageUrl = /^https:\/\//.test(d.photo.uri)
          ? d.photo.uri
          : "data:image/jpeg;base64," + (await jpeg(d.photo, [], true)).base64;
        result = await api("edit", { imageUrl, prompt });
      } else
        result = (
          await api("generate", {
            prompt,
            aspectRatio: d.ratio,
            modelId: engines[d.engine],
            userModelId: d.custom?.id,
          })
        ).image;
      refresh();
      go("Preview", { ...result, prompt, video });
    });
  }
  const label = video
    ? d.videoModel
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
        <T muted style={{ fontSize: 12, paddingLeft: 6 }}>
          {video
            ? "Estimated " +
              parseInt(d.seconds) *
                (d.videoModel === "Seedance Lite" ? 7 : 25) +
              " credits"
            : edit
              ? "AI edit · 5 credits"
              : d.engine === "FLUX Schnell" && !d.custom
                ? "Free allowance, then 5 credits"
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
          <Tap
            disabled={edit}
            style={[s.row, s.fill, { gap: 4 }]}
            onPress={() => go("Format")}
          >
            <View style={s.fill}>
              <T numberOfLines={1} bold style={{ fontSize: 13 }}>
                {label}
              </T>
              {!edit && (
                <T muted style={{ fontSize: 12 }}>
                  {d.ratio}
                  {video ? " · " + d.seconds : ""}
                </T>
              )}
            </View>
            {!edit && <Icon name="options-outline" size={17} />}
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
