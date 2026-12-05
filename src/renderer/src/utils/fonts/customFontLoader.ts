import {
  getCustomFontCssFamily,
  getCustomFontIdCssFamily,
  type CustomFontExt,
} from "@mutualzz/ui-core";
import { CDNRoutes } from "@mutualzz/types";
import { REST } from "@stores/REST.store";

const loaded = new Set<string>();
const pending = new Map<string, Promise<void>>();

const FONT_FORMATS: Record<CustomFontExt, string> = {
  woff2: "woff2",
  woff: "woff",
  ttf: "truetype",
  otf: "opentype",
};

function styleId(userId: string, hash: string) {
  return `custom-font-${userId}-${hash.slice(0, 16)}`;
}

function loadFontFace(
  key: string,
  elementId: string,
  cssFamily: string,
  source: string,
) {
  if (loaded.has(key)) return Promise.resolve();

  const inflight = pending.get(key);
  if (inflight) return inflight;

  const request = new Promise<void>((resolve, reject) => {
    if (document.getElementById(elementId)) {
      loaded.add(key);
      resolve();
      return;
    }

    const style = document.createElement("style");
    style.id = elementId;
    style.textContent = `
@font-face {
  font-family: '${cssFamily}';
  src: ${source};
  font-display: swap;
}
`;

    style.onload = () => {
      loaded.add(key);
      resolve();
    };
    style.onerror = () => reject(new Error(`Failed to load custom font: ${key}`));

    document.head.appendChild(style);

    // style elements don't always fire onload for @font-face; resolve next frame.
    requestAnimationFrame(() => {
      loaded.add(key);
      resolve();
    });
  })
    .finally(() => {
      pending.delete(key);
    });

  pending.set(key, request);
  return request;
}

export async function ensureCustomFont(
  userId: string,
  hash: string,
  ext: CustomFontExt = "woff2",
) {
  const url = REST.makeCDNUrl(CDNRoutes.profileFont(userId, hash, ext));
  return loadFontFace(
    `${userId}:${hash}`,
    styleId(userId, hash),
    getCustomFontCssFamily(hash),
    `url('${url}') format('${FONT_FORMATS[ext]}')`,
  );
}

export async function ensureCustomFontById(fontId: string) {
  const url = REST.makeCDNUrl(CDNRoutes.font(fontId));
  return loadFontFace(
    `id:${fontId}`,
    `custom-font-id-${fontId}`,
    getCustomFontIdCssFamily(fontId),
    `url('${url}')`,
  );
}
