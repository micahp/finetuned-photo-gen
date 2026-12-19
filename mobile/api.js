// Native fetch shares the OS cookie jar. Never persist passwords or mirror cookies into app storage.
const origin = (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/+$/, "");
export function absolute(path) {
  if (!path || !path.startsWith("/")) return path;
  return origin + path;
}
export async function api(
  path,
  body,
  method = body === undefined ? "GET" : "POST",
  signal,
) {
  if (!origin)
    throw Error(
      "Set EXPO_PUBLIC_API_URL to the Fine Photo Gen server and restart Expo.",
    );
  if (!/^https:\/\//.test(origin) && !__DEV__)
    throw Error("An HTTPS server is required.");
  const form = body instanceof FormData;
  const auth = body instanceof URLSearchParams;
  const headers = { Accept: "application/json" };
  if (auth)
    Object.assign(headers, {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Auth-Return-Redirect": "1",
    });
  else if (!form && body !== undefined)
    headers["Content-Type"] = "application/json";
  const response = await fetch(origin + "/api/" + path, {
    credentials: "include",
    method,
    signal,
    headers,
    body: form ? body : auth ? body.toString() : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.success === false || data?.error || !data) {
    const error = Error(
      typeof data?.error === "string"
        ? data.error
        : "Unable to complete request (" + response.status + ").",
    );
    error.status = response.status;
    throw error;
  }
  return data;
}
export async function authenticate(email, password) {
  const { csrfToken } = await api("auth/csrf");
  const { url } = await api(
    "auth/callback/credentials",
    new URLSearchParams({
      email,
      password,
      csrfToken,
      callbackUrl: origin + "/dashboard",
    }),
  );
  if (url?.includes("error=")) throw Error("Check your email and password.");
  const { user } = await api("auth/session");
  if (!user?.id) throw Error("Sign-in did not establish a session.");
  return user;
}
export async function logout() {
  const { csrfToken } = await api("auth/csrf");
  await api(
    "auth/signout",
    new URLSearchParams({ csrfToken, callbackUrl: origin }),
  );
}
export async function appendPhoto(form, key, photo, index = 0) {
  const name = "photo-" + index + ".jpg";
  if (/^(blob:|data:)/.test(photo.uri))
    form.append(key, await (await fetch(photo.uri)).blob(), name);
  else form.append(key, { uri: photo.uri, type: "image/jpeg", name });
}
