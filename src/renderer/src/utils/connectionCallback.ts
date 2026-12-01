export function readConnectionCallback(params: URLSearchParams) {
  const openid: Record<string, string> = {};

  for (const [key, value] of params.entries())
    if (key.startsWith("openid.")) openid[key] = value;

  return {
    openid,
    state: params.get("state") ?? "",
    code: params.get("code") ?? undefined,
    iss: params.get("iss") ?? undefined,
    error: params.get("error") ?? undefined
  };
}
