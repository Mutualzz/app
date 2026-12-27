export function normalizeExePath(raw: string) {
  return raw.trim().toLowerCase().replace(/\\/g, "/").replace(/^\/+/, "");
}

export function exeBaseName(exePath: string) {
  const normalized = normalizeExePath(exePath);
  return normalized.split("/").pop() || normalized;
}

function exePathFromCommandLine(commandLine?: string) {
  if (!commandLine) return undefined;
  const quoted = commandLine.match(/"((?:[a-z]:)?[\\/][^"]*?\.exe)"/i);
  if (quoted?.[1]) return quoted[1];
  const bare = commandLine.match(/(?:[a-z]:)?[\\/][^"]*?\.exe(?=$|\s)/i);
  return bare?.[0];
}

export function processExePath(proc: {
  name: string;
  commandLine?: string;
  path?: string;
}) {
  const raw =
    proc.path ||
    (/[\\/]/.test(proc.name) ? proc.name : undefined) ||
    exePathFromCommandLine(proc.commandLine);
  if (!raw || !/\.exe$/i.test(raw.trim())) return undefined;
  return `/${normalizeExePath(raw)}`;
}
