const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e);
    console.log(e);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  let user = null;
  await p.route("https://test.invalid/**", (r) => {
    const req = r.request(),
      path = new URL(req.url()).pathname.slice(5);
    if (req.method() === "OPTIONS") return r.fulfill({ status: 204 });
    if (path === "auth/callback/credentials")
      user = {
        id: "1",
        name: "Test",
        email: "test@example.org",
        isAdmin: true,
      };
    if (path === "auth/signout") user = null;
    const m = { id: "m1", name: "Studio", status: "ready" },
      job = {
        id: "j1",
        modelName: "Studio",
        modelId: "m1",
        status: "training",
        progress: 50,
      };
    const image = {
      id: "im1",
      imageUrl: "https://test.invalid/media",
      prompt: "A studio shot",
      generationParams: {
        model: "FLUX-test",
        seed: 0,
        steps: 4,
        aspectRatio: "16:9",
      },
      width: 1280,
      height: 720,
      creditsUsed: 0,
      createdAt: "2026-12-19T12:00:00Z",
    };
    const routes = {
      "auth/session": { user },
      "auth/csrf": { csrfToken: "test" },
      "auth/callback/credentials": { url: "https://test.invalid/dashboard" },
      "auth/register": { success: true },
      "auth/signout": { url: "/" },
      "dashboard/stats": {
        data: {
          user: { credits: 50, subscriptionPlan: "free" },
          stats: { imagesGenerated: 5 },
        },
      },
      "free-generation/remaining": { remaining: 3 },
      "dashboard/usage-limits": {
        data: { limits: { maxModels: 3, currentModels: 1 } },
      },
      "user/profile": { data: { name: "Test", email: "test@example.org" } },
      "dashboard/usage-analytics": {
        data: {
          currentPeriod: { creditsUsed: 3 },
          allTime: { totalCreditsUsed: 3 },
          recentTransactions: [],
        },
      },
      "user/settings": { data: { emailNotifications: true } },
      models: { models: [m] },
      "models/m1": { model: m },
      "training/jobs": { jobs: [job] },
      "training/jobs/j1": { job },
      "admin/models": { models: [m] },
      gallery: { images: [image] },
      "video/gallery": { videos: [] },
      generate: { image },
      edit: { url: image.imageUrl, prompt: "edit" },
      "video/generate": { video: { id: "v1", status: "processing" } },
      "video/status/v1": { video: { id: "v1", status: "failed" } },
    };
    if (req.url().endsWith("/media"))
      return r.fulfill({ path: "assets/cafe.jpg" });
    if (!routes[path]) errors.push(Error("unhandled " + path));
    r.fulfill({
      json: routes[path] || {},
      headers: {
        "access-control-allow-credentials": "true",
        "access-control-allow-origin": "http://localhost:8190",
      },
    });
  });
  const click = async (t) => {
    console.log(t);
    await p.getByText(t, { exact: true }).last().click();
  };
  const btn = async (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const snap = async (n) => {
    await p.waitForTimeout(450);
    if (process.env.SCREENSHOTS)
      await p.screenshot({ path: process.env.SCREENSHOTS + "/" + n + ".png" });
  };
  try {
    await p.goto("http://localhost:8190");
    await btn("Switch to light theme");
    await p.getByRole("button", { name: "Switch to dark theme" }).waitFor();
    await p.reload();
    await p.getByRole("button", { name: "Switch to dark theme" }).waitFor();
    await btn("Switch to dark theme");
    await snap("home");
    await click("Explorer");
    await snap("explore");
    await click("City lights");
    await snap("video");
    await click("Edit");
    await snap("edit");
    const pick = p.waitForEvent("filechooser");
    await btn("Choose photo");
    await (await pick).setFiles("assets/ocean.jpg");
    for (const tool of ["Square", "Rotate", "Flip", "Undo"]) await click(tool);
    await btn("Remove photo");
    await click("Video");
    await snap("intro");
    await click("Try it");
    await click("Generate");
    await click("FLUX Schnell");
    await click("16:9");
    await click("Done");
    await click("Neon nights");
    await btn("Create");
    await click("Create a new account");
    for (const [k, v] of [
      ["Name", "Test"],
      ["Email", "test@example.org"],
      ["Password", "abc123456"],
    ])
      await p.getByPlaceholder(k).fill(v);
    await p.getByLabel("Agree to terms").click();
    await click("Create account");
    await p.getByText("Plan", { exact: true }).waitFor();
    await btn("Create");
    await click("Edit photo");
    await click("Retouch");
    await btn("Create");
    await click("Animate");
    await btn("Create");
    await p.getByText("Generation unavailable").waitFor();
    await btn("Back");
    await click("Gallery");
    await btn("A studio shot");
    await p.getByText("FLUX-test", { exact: true }).waitFor();
    await p.getByText("1280 × 720 px", { exact: true }).waitFor();
    await snap("gallery-details");
    await btn("Back");
    await click("Videos");
    await click("Account");
    for (const path of [
      ["Models", "New model"],
      ["Models", "Studio"],
      ["Training", "Studio", "View model"],
      ["Billing"],
      ["Analytics"],
      ["Settings", "Notifications"],
      ["Settings", "Password"],
      ["Settings", "Profile"],
      ["Settings", "Delete account"],
      ["Legal", "Terms of use"],
      ["Legal", "DMCA policy"],
      ["Legal", "Privacy policy"],
      ["Legal", "Terms of service"],
      ["Legal", "Cookie policy"],
      ["Admin"],
    ]) {
      for (const v of path) await click(v);
      for (const v of path) await btn("Back");
    }
    await click("Sign out");
    await p.getByText("Sign in", { exact: true }).waitFor();
    if (errors.length) throw errors[0];
  } catch (e) {
    console.log(String(e).slice(0, 500), await p.locator("body").innerText());
    process.exitCode = 1;
    await snap("failed");
  } finally {
    await b.close();
  }
})();
