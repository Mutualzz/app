import { customGamesAsCatalog } from "./customGameCatalog";
import { exeBaseName, normalizeExePath, processExePath } from "./exePath";
import type { GameCatalogEntry } from "./gameCatalog.types";
import { getOfficialGameCatalog } from "./remoteGameCatalog";

export type {
  GameCatalogEntry,
  CustomGameCatalogEntry,
  GameArgMatcher
} from "./gameCatalog.types";
export {
  addCustomGame,
  removeCustomGame,
  renameCustomGame,
  listCustomGames
} from "./customGameCatalog";
export {
  FALLBACK_GAME_CATALOG,
  BUILTIN_GAME_CATALOG
} from "./builtinGameCatalog";
export {
  ensureRemoteGameCatalog,
  getOfficialGameCatalog,
  getRemoteGameCatalogUpdatedAt
} from "./remoteGameCatalog";

function normalizeExe(exe: string) {
  const key = exe.trim().toLowerCase();
  if (!key) return "";
  return key.endsWith(".exe") ? key : `${key}.exe`;
}

function processBaseName(name: string) {
  const base = name.split(/[/\\]/).pop() || name;
  return normalizeExe(base);
}

export function isBuiltinGameExe(exe: string): boolean {
  const key = normalizeExe(exe);
  if (!key) return false;
  return getOfficialGameCatalog().some((entry) =>
    entry.exes.some((e) => normalizeExe(e) === key)
  );
}

export function getGameCatalog(): GameCatalogEntry[] {
  const byId = new Map<string, GameCatalogEntry>();
  const officialExes = new Set(
    getOfficialGameCatalog().flatMap((entry) =>
      entry.exes.map((exe) => normalizeExe(exe))
    )
  );

  for (const entry of getOfficialGameCatalog()) {
    byId.set(entry.id, {
      ...entry,
      exes: entry.exes.map((e) => normalizeExe(e)),
      ...(entry.paths ? { paths: entry.paths.map(normalizeExePath) } : {}),
      argMatchers: entry.argMatchers?.map((matcher) => ({
        exe: normalizeExe(matcher.exe),
        includes: matcher.includes.map((s) => s.toLowerCase())
      }))
    });
  }

  for (const entry of customGamesAsCatalog()) {
    const exes = entry.exes.map((e) => normalizeExe(e));
    if (exes.some((exe) => officialExes.has(exe))) continue;
    byId.set(entry.id, {
      ...entry,
      exes
    });
  }

  return [...byId.values()];
}

export function getCatalogExeFilter(): string[] {
  const exes = new Set<string>();
  for (const entry of getGameCatalog()) {
    for (const exe of entry.exes) exes.add(normalizeExe(exe));
    for (const exePath of entry.paths ?? []) exes.add(exeBaseName(exePath));
    for (const matcher of entry.argMatchers ?? []) {
      exes.add(normalizeExe(matcher.exe));
    }
  }
  return [...exes];
}

function pathEndsWith(exePath: string, suffix: string) {
  return exePath === suffix || exePath.endsWith(`/${suffix}`);
}

export function processMatchesGame(
  proc: { name: string; commandLine?: string; path?: string },
  entry: GameCatalogEntry
): boolean {
  const key = processBaseName(proc.name);
  if (!key) return false;

  const exePath = processExePath(proc);
  const pathRules = (entry.paths ?? []).filter(
    (suffix) => exeBaseName(suffix) === key
  );

  if (exePath && pathRules.some((suffix) => pathEndsWith(exePath, suffix))) {
    return true;
  }

  if (entry.exes.some((exe) => exe === key)) {
    if (!pathRules.length || !exePath) return true;
  }

  const commandLine = (proc.commandLine ?? "").toLowerCase();
  for (const matcher of entry.argMatchers ?? []) {
    if (matcher.exe !== key) continue;
    if (
      matcher.includes.some((needle) =>
        commandLine.includes(needle.toLowerCase())
      )
    ) {
      return true;
    }
  }

  return false;
}

export function findMatchingProcess<
  T extends { name: string; commandLine?: string; path?: string }
>(entry: GameCatalogEntry, processes: T[]): T | undefined {
  return processes.find((proc) => processMatchesGame(proc, entry));
}

export function matchGamesFromProcesses(
  processes: { name: string; commandLine?: string; path?: string }[]
): GameCatalogEntry[] {
  const catalog = getGameCatalog();
  const byExe = new Map<string, GameCatalogEntry[]>();
  const withMatchers: GameCatalogEntry[] = [];

  for (const entry of catalog) {
    const keys = new Set([
      ...entry.exes.map((exe) => normalizeExe(exe)),
      ...(entry.paths ?? []).map((exePath) => exeBaseName(exePath))
    ]);
    for (const key of keys) {
      const list = byExe.get(key);
      if (list) list.push(entry);
      else byExe.set(key, [entry]);
    }
    if (entry.argMatchers?.length) withMatchers.push(entry);
  }

  const matched = new Map<string, GameCatalogEntry>();

  for (const proc of processes) {
    const key = processBaseName(proc.name);
    for (const entry of byExe.get(key) ?? []) {
      if (processMatchesGame(proc, entry)) matched.set(entry.id, entry);
    }
    for (const entry of withMatchers) {
      if (processMatchesGame(proc, entry)) {
        matched.set(entry.id, entry);
      }
    }
  }

  return [...matched.values()];
}
