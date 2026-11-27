import { app, session } from "electron";

const toOrigin = (url: string | undefined) => {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
};

export function setupUserAgent() {
  const userAgent = `Mutualzz-Desktop/${app.getVersion()}`;
  const origins = new Set(
    [
      import.meta.env.VITE_API_URL,
      import.meta.env.VITE_WS_URL,
      import.meta.env.VITE_CDN_URL
    ]
      .map(toOrigin)
      .filter((origin): origin is string => origin !== null)
  );

  session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    if (origins.has(toOrigin(details.url) ?? "")) {
      details.requestHeaders["User-Agent"] = userAgent;
    }
    callback({ requestHeaders: details.requestHeaders });
  });
}
