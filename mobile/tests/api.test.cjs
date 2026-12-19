const { test } = require("node:test");
const assert = require("node:assert/strict");
process.env.EXPO_PUBLIC_API_URL = "https://test.invalid/";
const { authenticate, api, logout, absolute } = require("../api.js");
test("NextAuth posts form with CSRF, reads session and signs out", async (t) => {
  const calls = [];
  const results = [
    { csrfToken: "c" },
    { url: "/dashboard" },
    { user: { id: "a" } },
    { csrfToken: "d" },
    { url: "/" },
  ];
  t.mock.method(global, "fetch", async (url, opts) => {
    calls.push({ url, ...opts });
    return Response.json(results.shift());
  });
  assert.equal((await authenticate("a+b@example.org", "a&b")).id, "a");
  await logout();
  assert.deepEqual(
    calls.map((x) => x.url.split("/auth/")[1]),
    ["csrf", "callback/credentials", "session", "csrf", "signout"],
  );
  for (const c of calls) assert.equal(c.credentials, "include");
  assert.equal(new URLSearchParams(calls[1].body).get("password"), "a&b");
  assert.equal(new URLSearchParams(calls[4].body).get("csrfToken"), "d");
  assert.equal(calls[1].headers["X-Auth-Return-Redirect"], "1");
});
test("Rejects a credential error even with an existing session", async (t) => {
  t.mock.method(global, "fetch", async () =>
    Response.json({ url: "/login?error=CredentialsSignin" }),
  );
  await assert.rejects(authenticate("a", "p"), /password/);
});
test("Rejects missing session and failed generation", async (t) => {
  t.mock.method(global, "fetch", async () => Response.json({}));
  await assert.rejects(authenticate("a", "p"), /session/);
  global.fetch.mock.mockImplementation(async () =>
    Response.json({ error: "Insufficient credits" }, { status: 402 }),
  );
  await assert.rejects(api("generate", { prompt: "hi" }), {
    message: "Insufficient credits",
    status: 402,
  });
});
test("Multipart requests allow automatic boundary and resolve relative paths", async (t) => {
  const form = new FormData();
  t.mock.method(global, "fetch", async (url, opts) => {
    assert.equal(url, "https://test.invalid/api/video/generate");
    assert.equal(opts.body, form);
    assert.equal(opts.headers["Content-Type"], undefined);
    return Response.json({ success: true });
  });
  await api("video/generate", form);
  assert.equal(absolute("/media"), "https://test.invalid/media");
});
