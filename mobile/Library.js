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
import * as Clipboard from "expo-clipboard";
import { detailRows } from "./details";
import catalog from "./catalog.json";
import { pick, share, jpeg } from "./media";

export function Gallery({ go, version, run, refresh }) {
  const { s, colors } = useTheme();

  const [type, choose] = useState("Photos"),
    [page, setPage] = useState(1);
  const video = type === "Videos";
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [ratio, setRatio] = useState("All"),
    [model, setModel] = useState("All"),
    [date, setDate] = useState("All"),
    [sort, setSort] = useState("Newest"),
    [layout, setLayout] = useState("Grid"),
    [filters, setFilters] = useState(false),
    [selecting, setSelecting] = useState(false),
    [selected, select] = useState([]),
    [confirmDelete, setConfirmDelete] = useState(false);
  function reset() {
    setPage(1);
    select([]);
    setConfirmDelete(false);
  }
  const queryParams = new URLSearchParams({ page: String(page), limit: "24" });
  if (query) queryParams.set("search", query);
  if (ratio !== "All") queryParams.set("aspectRatio", ratio);
  if (model !== "All") queryParams.set("modelId", model);
  if (date !== "All") queryParams.set("dateRange", date.toLowerCase());
  if (sort === "Oldest") queryParams.set("order", "asc");
  if (sort === "Prompt A–Z") {
    queryParams.set("orderBy", "prompt");
    queryParams.set("order", "asc");
  }

  return (
    <Page>
      <Choices
        values={["Photos", "Videos"]}
        value={type}
        change={(v) => {
          choose(v);
          setModel("All");
          setSelecting(false);
          reset();
        }}
      />
      <Field
        label="Search by prompt"
        value={search}
        onChangeText={setSearch}
        onSubmitEditing={() => {
          setQuery(search.trim());
          reset();
        }}
        returnKeyType="search"
      />
      <View style={s.row}>
        <Button
          label="Search"
          onPress={() => {
            setQuery(search.trim());
            reset();
          }}
        />
        <Button
          label={filters ? "Hide filters" : "Filters"}
          onPress={() => setFilters(!filters)}
        />
        <Button
          label={selecting ? "Done" : "Select"}
          onPress={() => {
            setSelecting(!selecting);
            select([]);
            setConfirmDelete(false);
          }}
        />
      </View>
      {filters && (
        <View style={s.panel}>
          <T bold>Model</T>
          <Choices
            values={[
              "All",
              ...(video ? catalog.video : catalog.images).map((m) => m.id),
            ]}
            value={model}
            change={(v) => {
              setModel(v);
              reset();
            }}
          />
          <T bold>Aspect ratio</T>
          <Choices
            values={["All", "1:1", "16:9", "9:16", "3:4", "4:3", "4:5"]}
            value={ratio}
            change={(v) => {
              setRatio(v);
              reset();
            }}
          />
          <T bold>Date</T>
          <Choices
            values={["All", "Today", "Week", "Month"]}
            value={date}
            change={(v) => {
              setDate(v);
              reset();
            }}
          />
          <T bold>Sort</T>
          <Choices
            values={["Newest", "Oldest", "Prompt A–Z"]}
            value={sort}
            change={(v) => {
              setSort(v);
              reset();
            }}
          />
        </View>
      )}
      <Choices
        values={["Grid", "Wide", "List"]}
        value={layout}
        change={setLayout}
      />
      {selecting && (
        <View style={s.panel}>
          <T>{selected.length} selected</T>
          {
            <Button
              danger
              disabled={!selected.length}
              label={
                confirmDelete ? "Confirm delete selected" : "Delete selected"
              }
              onPress={() =>
                confirmDelete
                  ? run(async () => {
                      for (const id of selected)
                        await api(
                          (video ? "video/" : "") +
                            "gallery/" +
                            encodeURIComponent(id),
                          undefined,
                          "DELETE",
                        );
                      reset();
                      refresh();
                    })
                  : setConfirmDelete(true)
              }
            />
          }
        </View>
      )}
      <Data
        refresh={version}
        path={(video ? "video/" : "") + "gallery?" + queryParams.toString()}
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
                      onPress={() =>
                        selecting
                          ? (select((old) =>
                              old.includes(item.id)
                                ? old.filter((x) => x !== item.id)
                                : [...old, item.id],
                            ),
                            setConfirmDelete(false))
                          : go("Preview", { ...item, video })
                      }
                      style={{
                        width: layout === "Grid" ? "48%" : "100%",
                        aspectRatio:
                          layout === "Wide"
                            ? 1.7
                            : layout === "List"
                              ? 3
                              : 0.86,
                        borderWidth: selected.includes(item.id) ? 3 : 0,
                        borderColor: colors.accentText,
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
                      {layout === "List" && (
                        <View
                          style={{
                            position: "absolute",
                            bottom: 0,
                            left: 0,
                            right: 0,
                            backgroundColor: "#151120cc",
                            padding: 8,
                          }}
                        >
                          <T style={{ color: "white" }} numberOfLines={2}>
                            {item.prompt}
                          </T>
                        </View>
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
                          <T style={{ color: "white" }}>{item.status}</T>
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
      <View style={s.panel}>
        <T bold>Prompt</T>
        <T selectable>{result.prompt || "No prompt recorded"}</T>
        <Button
          label="Copy prompt"
          disabled={!result.prompt}
          onPress={() => run(() => Clipboard.setStringAsync(result.prompt))}
        />
      </View>
      {!!result.logs && (
        <View style={s.panel}>
          <T bold>Generation logs</T>
          <T selectable>
            {typeof result.logs === "string"
              ? result.logs
              : JSON.stringify(result.logs, null, 2)}
          </T>
        </View>
      )}
      {typeof result.progress === "number" && (
        <T muted>Progress: {result.progress}%</T>
      )}
      <View style={s.panel}>
        <T style={s.title}>Generation details</T>
        {detailRows(result).map(([label, value]) => (
          <View key={label} style={[s.spread, { alignItems: "flex-start" }]}>
            <T muted>{label}</T>
            <T selectable style={{ flex: 1, textAlign: "right" }}>
              {String(value)}
            </T>
          </View>
        ))}
        {!detailRows(result).length && (
          <T muted>Metadata unavailable for this generation.</T>
        )}
      </View>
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
      {((!video && result.imageUrl) ||
        (video && result.status !== "processing" && result.id)) && (
        <Button
          danger
          label={
            remove
              ? "Confirm removal"
              : video
                ? "Remove video from gallery"
                : "Delete image"
          }
          onPress={() =>
            remove
              ? run(async () => {
                  await api(
                    (video ? "video/" : "") +
                      "gallery/" +
                      encodeURIComponent(result.id),
                    undefined,
                    "DELETE",
                  );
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
  const [description, describe] = useState(""),
    [base, setBase] = useState("black-forest-labs/FLUX.1-dev"),
    [steps, setSteps] = useState("1000"),
    [rate, setRate] = useState("0.0001"),
    [rank, setRank] = useState("16");
  const valid =
    Number(steps) >= 500 &&
    Number(steps) <= 3000 &&
    Number.isInteger(Number(steps)) &&
    Number(rate) >= 0.0001 &&
    Number(rate) <= 0.01 &&
    Number(rank) >= 8 &&
    Number(rank) <= 128 &&
    Number.isInteger(Number(rank));
  async function train() {
    try {
      progress("Preparing model…");
      const current =
        model ||
        (
          await api("models/create", {
            name: name.trim(),
            description: description.trim() || undefined,
            baseModel: base,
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
        trainingParams: {
          steps: Number(steps),
          learningRate: Number(rate),
          loraRank: Number(rank),
        },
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
      {!model && (
        <>
          <Field
            label="Description (optional)"
            value={description}
            onChangeText={describe}
          />
          <T bold>Base model</T>
          <Choices
            values={["black-forest-labs/FLUX.1-dev", "stability-ai/sdxl"]}
            value={base}
            change={setBase}
          />
        </>
      )}
      <T bold>Training configuration</T>
      <T muted>Steps (500–3000), learning rate (0.0001–0.01), rank (8–128)</T>
      <Field
        label="Training steps"
        value={steps}
        onChangeText={setSteps}
        keyboardType="numeric"
      />
      <Field
        label="Learning rate"
        value={rate}
        onChangeText={setRate}
        keyboardType="decimal-pad"
      />
      <Field
        label="LoRA rank"
        value={rank}
        onChangeText={setRank}
        keyboardType="numeric"
      />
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
          !valid ||
          !name.trim() ||
          photos.length < 10 ||
          photos.length > 20 ||
          !!stage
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
            const rows =
              admin || training
                ? all.filter(
                    (m) =>
                      (status === "All" || m.status === status) &&
                      [m.name, m.modelName, m.id, m.userEmail]
                        .join(" ")
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                  )
                : all;
            return (
              <View style={s.panel}>
                {(admin || training) && (
                  <>
                    <Field
                      label={
                        admin
                          ? "Search models or owners"
                          : "Search training jobs"
                      }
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
                {!job && (
                  <>
                    <T bold>Model information</T>
                    {[
                      "description",
                      "triggerWord",
                      "baseModel",
                      "validationStatus",
                      "validationError",
                      "huggingfaceRepo",
                      "trainingCompletedAt",
                    ].map(
                      (k) =>
                        m[k] != null && (
                          <T key={k}>
                            {k.replace(/([A-Z])/g, " $1")}: {String(m[k])}
                          </T>
                        ),
                    )}
                    <T bold>Training images</T>
                    {m.trainingImages?.map((img) => (
                      <T muted key={img.id}>
                        {img.originalFilename} ·{" "}
                        {img.fileSize
                          ? Math.round(img.fileSize / 1024) + " KB"
                          : ""}
                      </T>
                    ))}
                  </>
                )}
                {job && (
                  <>
                    <T bold>Training configuration</T>
                    {Object.entries(m.trainingParams || {}).map(
                      ([key, value]) => (
                        <T key={key}>
                          {key}: {String(value)}
                        </T>
                      ),
                    )}
                    <T muted>
                      {m.trainingImages ?? "—"} photos · {m.creditsUsed ?? "—"}{" "}
                      credits
                    </T>
                    {m.error && <T>{String(m.error)}</T>}
                    {m.logs && (
                      <>
                        <T bold>Training logs</T>
                        <T selectable>{String(m.logs)}</T>
                      </>
                    )}
                    {m.debugData && (
                      <>
                        <T bold>Debug data</T>
                        <T selectable>{JSON.stringify(m.debugData, null, 2)}</T>
                      </>
                    )}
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
