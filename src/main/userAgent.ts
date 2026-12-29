import { app, session } from "electron";

const toOrigin = (url: string | undefined) => {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
};

const EMBED_REFERRER = "https://mutualzz.com/";
const YOUTUBE_ORIGINS = new Set([
  "https://www.youtube.com",
  "https://www.youtube-nocookie.com"
]);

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
    if (
      details.resourceType === "subFrame" &&
      YOUTUBE_ORIGINS.has(toOrigin(details.url) ?? "") &&
      !details.referrer &&
      !details.requestHeaders["Referer"]
    ) {
      details.requestHeaders["Referer"] = EMBED_REFERRER;
    }
    callback({ requestHeaders: details.requestHeaders });
  });
}
