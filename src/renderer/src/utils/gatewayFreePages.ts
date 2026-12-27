const GATEWAY_FREE_PAGES = new Set([
  "/",
  "/about",
  "/appeal",
  "/credits",
  "/disclaimer",
  "/download",
  "/guidelines",
  "/privacy",
  "/reset",
  "/status",
  "/support",
  "/tos",
  "/verify-age/done"
]);

export const isGatewayFreePage = (pathname: string) =>
  GATEWAY_FREE_PAGES.has(pathname.replace(/\/+$/, "") || "/");
