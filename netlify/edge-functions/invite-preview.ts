interface InvitePreview {
  code: string;
  space?: {
    id: string;
    name: string;
    icon?: string | null;
    description?: string | null;
    memberCount?: number;
  } | null;
}

declare const Netlify: { env: { get(name: string): string | undefined } };

const CRAWLER_PATTERN =
  /discordbot|twitterbot|facebookexternalhit|facebot|slackbot|telegrambot|whatsapp|linkedinbot|redditbot|embedly|pinterest|skypeuripreview|mastodon|bluesky|iframely/i;

const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;
const API_TIMEOUT_MS = 3000;

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ] ?? character
  );

const timeout = (milliseconds: number) =>
  new Promise<null>((resolve) => setTimeout(() => resolve(null), milliseconds));

async function loadInvite(code: string): Promise<InvitePreview | null> {
  const apiUrl = Netlify.env.get("VITE_API_URL");
  if (!apiUrl) return null;

  const response = await Promise.race([
    fetch(`${apiUrl}/invites/${code}`),
    timeout(API_TIMEOUT_MS)
  ]);
  if (!response?.ok) return null;

  return (await response.json()) as InvitePreview;
}

export default async (request: Request) => {
  if (!CRAWLER_PATTERN.test(request.headers.get("user-agent") ?? "")) return;

  const url = new URL(request.url);
  const code = url.pathname.split("/")[2] ?? "";
  if (!CODE_PATTERN.test(code)) return;

  const invite = await loadInvite(code).catch(() => null);
  const space = invite?.space;
  if (!space) return;

  const cdnUrl = Netlify.env.get("VITE_CDN_URL");
  const image =
    space.icon && cdnUrl
      ? `${cdnUrl}/spaces/${space.id}/icons/${space.icon}.png?format=png&size=256`
      : `${url.origin}/icon512.png`;
  const title = escapeHtml(`Join ${space.name} on Mutualzz`);
  const description = escapeHtml(
    space.description?.slice(0, 200) || `Join ${space.name} on Mutualzz.`
  );
  const pageUrl = escapeHtml(`${url.origin}/invite/${code}`);
  const imageUrl = escapeHtml(image);

  return new Response(
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="theme-color" content="#88449a" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Mutualzz" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${pageUrl}" />
    <meta property="og:image" content="${imageUrl}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${imageUrl}" />
  </head>
  <body><a href="${pageUrl}">${title}</a></body>
</html>`,
    {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=300"
      }
    }
  );
};

export const config = { path: "/invite/*", onError: "bypass" };
