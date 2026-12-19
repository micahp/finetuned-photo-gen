import { useTheme } from "./ui";
import React, { useState, useEffect } from "react";
import { Image, View, useWindowDimensions } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import {
  Page,
  Data,
  Choices,
  T,
  s,
  Button,
  Tap,
  Icon,
  Field,
  Row,
  accent,
} from "./ui";
import { api, absolute, appendPhoto } from "./api";
import { pick, share, jpeg } from "./media";

export function Gallery({ go, version }) {
  const { s, colors } = useTheme();

  const [type, choose] = useState("Photos"),
    [page, setPage] = useState(1);
  const video = type === "Videos";
  return (
    <Page>
      <Choices
        values={["Photos", "Videos"]}
        value={type}
        change={(v) => {
          choose(v);
          setPage(1);
        }}
      />
      <Data
        refresh={version}
        path={(video ? "video/" : "") + "gallery?page=" + page + "&limit=24"}
      >
        {(data) => {
          const items = video ? data.videos : data.images;
          return (
            <>
              <View style={s.wrap}>
                {items.map((item) => {
                  const uri = absolute(
                    video ? item.thumbnailUrl : item.imageUrl,
                  );
                  return (
                    <Tap
                      key={item.id}
                      accessibilityLabel={item.prompt || "View generation"}
                      onPress={() => go("Preview", { ...item, video })}
                      style={{
                        width: "48%",
                        aspectRatio: 0.86,
                        overflow: "hidden",
                        borderRadius: 20,
                        backgroundColor: colors.field,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {uri ? (
                        <Image
                          source={{ uri }}
                          style={{ height: "100%", width: "100%" }}
                        />
                      ) : (
                        <Icon name="film-outline" />
                      )}
                      {video && (
                        <View
                          style={{
                            position: "absolute",
                            bottom: 10,
                            left: 10,
                            backgroundColor: "#151120cc",
                            padding: 7,
                            borderRadius: 12,
                          }}
                        >
                          <T>{item.status}</T>
                        </View>
                      )}
                    </Tap>
                  );
                })}
              </View>
              {!items.length && <T muted>No {type.toLowerCase()} here yet.</T>}
              <View style={s.spread}>
                {page > 1 && (
                  <Button label="Previous" onPress={() => setPage(page - 1)} />
                )}
                {page < data.pagination?.totalPages && (
                  <Button label="Next" onPress={() => setPage(page + 1)} />
                )}
              </View>
            </>
          );
        }}
      </Data>
    </Page>
  );
}
function Player({ uri }) {
  const player = useVideoPlayer(uri);
  const [rate, speed] = useState("1×"),
    [loop, toggle] = useState(false);
  return (
    <>
      <VideoView
        player={player}
        style={{ width: "100%", aspectRatio: 1 }}
        nativeControls
        contentFit="contain"
      />
      <T bold>Playback speed</T>
      <Choices
        values={["0.5×", "1×", "1.5×", "2×"]}
        value={rate}
        change={(v) => {
          player.playbackRate = parseFloat(v);
          speed(v);
        }}
      />
      <Button
        label={loop ? "Stop looping" : "Loop preview"}
        onPress={() => {
          player.loop = !loop;
          toggle(!loop);
        }}
      />
      <T muted>Sharing uses the original clip.</T>
    </>
  );
}
export function Preview({ item, run, openDraft, root, refresh }) {
  const { s } = useTheme();

  const [result, set] = useState(item),
    [error, fail] = useState(""),
    [retry, bump] = useState(0),
    [remove, confirm] = useState(false);
  const { height } = useWindowDimensions();
  const uri = absolute(result.videoUrl || result.imageUrl || result.url),
    video = item.video;
  useEffect(() => {
    if (!video || result.status !== "processing") return;
    let active = true,
      timer;
    async function poll() {
      try {
        const { video: next } = await api(
          "video/status/" + encodeURIComponent(item.jobId || item.id),
        );
        if (active) {
          set((old) => ({ ...old, ...next }));
          if (next.status === "processing") timer = setTimeout(poll, 5000);
          else refresh();
        }
      } catch (e) {
        if (active) fail(e.message);
      }
    }
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [retry, result.status]);
  return (
    <Page>
      {uri ? (
        video ? (
          <Player uri={uri} />
        ) : (
          <Image
            source={{ uri }}
            resizeMode="contain"
            style={{ width: "100%", height: height * 0.44, borderRadius: 20 }}
          />
        )
      ) : (
        <View style={s.panel}>
          <T>
            {result.status === "processing"
              ? "Creating video… You can return from Gallery."
              : "Generation unavailable"}
          </T>
          {!!error && (
            <>
              <T>{error}</T>
              <Button
                label="Retry"
                onPress={() => {
                  fail("");
                  bump(retry + 1);
                }}
              />
            </>
          )}
        </View>
      )}
      <T>{result.prompt}</T>
      {!!uri && (
        <Button
          primary
          label="Save or share"
          icon="share-outline"
          onPress={() => run(() => share(uri, video))}
        />
      )}
      {!video && uri && (
        <>
          <Button
            label="Edit photo"
            onPress={() => openDraft({ mode: "Edit", photo: { uri } })}
          />
          <Button
            label="Animate"
            onPress={() =>
              openDraft({ mode: "Video", ratio: "9:16", photo: { uri } })
            }
          />
        </>
      )}
      <Button
        label="Reuse prompt"
        onPress={() =>
          openDraft({
            mode: video ? "Video" : "Generate",
            prompt: result.prompt || "",
          })
        }
      />
      {!video && result.imageUrl && (
        <Button
          danger
          label={remove ? "Confirm permanent deletion" : "Delete image"}
          onPress={() =>
            remove
              ? run(async () => {
                  await api("gallery/" + result.id, undefined, "DELETE");
                  refresh();
                  root("Gallery");
                })
              : confirm(true)
          }
        />
      )}
    </Page>
  );
}
export function NewModel({ run, root, refresh, item }) {
  const { s } = useTheme();

  const [name, rename] = useState(item?.name || ""),
    [word, trigger] = useState(""),
    [photos, choose] = useState([]),
    [model, set] = useState(item),
    [uploaded, store] = useState([]),
    [stage, progress] = useState("");
  async function train() {
    try {
      progress("Preparing model…");
      const current =
        model ||
        (
          await api("models/create", {
            name: name.trim(),
            triggerWord: word.trim() || undefined,
            skipTraining: true,
          })
        ).model;
      set(current);
      let files = uploaded;
      if (!files.length) {
        const form = new FormData();
        form.append("userModelId", current.id);
        for (const [i, photo] of photos.entries()) {
          progress("Preparing photo " + (i + 1) + " of " + photos.length);
          await appendPhoto(form, "images", await jpeg(photo), i);
        }
        progress("Uploading photos…");
        const result = await api("models/training-images", form);
        if (result.uploads.length !== photos.length)
          throw Error(
            "Some uploads failed. Inspect this model before retrying.",
          );
        files = result.uploads;
        store(files);
      }
      progress("Starting training…");
      await api("models/start-training", {
        modelId: current.id,
        trainingImages: files,
      });
      refresh();
      root("Training");
    } finally {
      progress("");
    }
  }
  return (
    <Page>
      <T muted>
        Choose 10–20 clear photos of the same subject, with different angles and
        lighting. Only upload photos you have permission to use.
      </T>
      <Field
        label="Model name"
        value={name}
        editable={!model}
        onChangeText={rename}
      />
      {!model && (
        <Field
          label="Trigger word (optional)"
          value={word}
          onChangeText={trigger}
        />
      )}
      <Button
        icon="images-outline"
        disabled={!!uploaded.length}
        label={photos.length ? photos.length + " selected" : "Select photos"}
        onPress={() =>
          run(async () => {
            const a = await pick(false, true);
            if (a.length) choose(a);
          })
        }
      />
      <View style={s.wrap}>
        {photos.map((p, i) => (
          <Tap
            key={i}
            disabled={!!uploaded.length}
            onPress={() => choose(photos.filter((_, j) => j !== i))}
          >
            <Image source={p} style={s.thumb} />
          </Tap>
        ))}
      </View>
      <Button
        primary
        label={stage || "Upload and start training"}
        disabled={
          !name.trim() || photos.length < 10 || photos.length > 20 || !!stage
        }
        onPress={() => run(train)}
      />
    </Page>
  );
}
export function Models({
  screen,
  item,
  go,
  run,
  root,
  refresh,
  version,
  openDraft,
}) {
  const { s, accent, colors } = useTheme();

  const [remove, confirm] = useState(false);
  const [query, search] = useState(""),
    [status, filter] = useState("All");
  const job = screen === "Training job",
    detail = job || screen === "Model details",
    training = job || screen === "Training",
    admin = screen === "Admin";
  const path =
    (admin ? "admin/models" : training ? "training/jobs" : "models") +
    (detail ? "/" + item.id : "");
  return (
    <Page>
      {screen === "Models" && (
        <>
          <Button
            label="New model"
            primary
            icon="add"
            onPress={() => go("New model")}
          />
          <Button label="Training jobs" onPress={() => go("Training")} />
        </>
      )}
      <Data path={path} refresh={version}>
        {(data) => {
          if (!detail) {
            const all = training ? data.jobs : data.models;
            const rows = admin
              ? all.filter(
                  (m) =>
                    (status === "All" || m.status === status) &&
                    [m.name, m.userEmail]
                      .join(" ")
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                )
              : all;
            return (
              <View style={s.panel}>
                {admin && (
                  <>
                    <Field
                      label="Search models or owners"
                      value={query}
                      onChangeText={search}
                    />
                    <Choices
                      values={["All", ...new Set(all.map((x) => x.status))]}
                      value={status}
                      change={filter}
                    />
                    <T muted>
                      {rows.length} of {all.length} models
                    </T>
                  </>
                )}
                {!rows.length && (
                  <T muted>
                    {training ? "No training jobs yet." : "No models yet."}
                  </T>
                )}
                {rows.map((m) =>
                  admin ? (
                    <View key={m.id}>
                      <T bold>{m.name}</T>
                      <T muted>
                        {m.userEmail} · {m.status}
                      </T>
                    </View>
                  ) : (
                    <Row
                      key={m.id}
                      icon={training ? "pulse-outline" : "cube-outline"}
                      label={m.modelName || m.name}
                      detail={m.status}
                      onPress={() =>
                        go(training ? "Training job" : "Model details", m)
                      }
                    />
                  ),
                )}
              </View>
            );
          }
          const m = data.job || data.model;
          return (
            <>
              <View style={s.panel}>
                <T style={s.title}>{m.name || m.modelName || item.modelName}</T>
                <T style={{ color: colors.accentText }}>{m.status}</T>
                {!job && (
                  <>
                    <T muted>
                      {m._count?.trainingImages || 0} training photos ·{" "}
                      {m._count?.generatedImages || 0} generations
                    </T>
                    {m.status === "ready" && !m.replicateModelId && (
                      <T>This model has no Replicate ID for generation.</T>
                    )}
                    <View style={s.wrap}>
                      {m.generatedImages?.map((image) => (
                        <Tap
                          key={image.id}
                          onPress={() => go("Preview", image)}
                        >
                          <Image
                            style={s.thumb}
                            source={{ uri: absolute(image.imageUrl) }}
                          />
                        </Tap>
                      ))}
                    </View>
                  </>
                )}
                {typeof m.progress === "number" && (
                  <>
                    <View
                      style={{ backgroundColor: colors.progress, height: 6 }}
                    >
                      <View
                        style={{
                          backgroundColor: accent,
                          height: 6,
                          width: Math.min(100, Math.max(0, m.progress)) + "%",
                        }}
                      />
                    </View>
                    <T>{m.progress}%</T>
                  </>
                )}
                {[
                  m.stage,
                  m.triggerWord,
                  m.validationError,
                  m.errorMessage,
                  m.createdAt && new Date(m.createdAt).toLocaleString(),
                ]
                  .filter((x) => typeof x === "string")
                  .map((x, i) => (
                    <T muted key={i}>
                      {x}
                    </T>
                  ))}
              </View>
              {job ? (
                m.modelId &&
                m.modelId !== "unknown" && (
                  <Button
                    label="View model"
                    onPress={() => go("Model details", { id: m.modelId })}
                  />
                )
              ) : (
                <>
                  {m.status === "ready" && !!m.replicateModelId && (
                    <Button
                      primary
                      label="Generate with this model"
                      onPress={() =>
                        openDraft({ custom: m, prompt: m.triggerWord || "" })
                      }
                    />
                  )}
                  {m.status === "pending" && (
                    <Button
                      label="Add training photos"
                      onPress={() => go("New model", m)}
                    />
                  )}
                  <Button
                    danger
                    label={
                      remove ? "Confirm permanent deletion" : "Delete model"
                    }
                    onPress={() =>
                      remove
                        ? run(async () => {
                            await api(
                              "models/" + item.id + "/delete",
                              undefined,
                              "DELETE",
                            );
                            refresh();
                            root("Models");
                          })
                        : confirm(true)
                    }
                  />
                </>
              )}
            </>
          );
        }}
      </Data>
    </Page>
  );
}
