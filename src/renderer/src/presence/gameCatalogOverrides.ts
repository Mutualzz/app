import type { GameArgMatcher, GameCatalogEntry } from "./gameCatalog.types";

export interface GameCatalogOverride {
  matchExes: string[];
  name?: string;
  exes?: string[];
  argMatchers?: GameArgMatcher[];
}

const MINECRAFT_CLIENT_MARKERS = [
  "net.minecraft.client",
  "knotclient",
  "forgeclient"
];

const GENERIC_RUNTIME_EXES = new Set([
  "sh.exe",
  "bash.exe",
  "zsh.exe",
  "fish.exe",
  "dash.exe",
  "cmd.exe",
  "powershell.exe",
  "pwsh.exe",
  "conhost.exe",
  "java.exe",
  "javaw.exe",
  "python.exe",
  "pythonw.exe",
  "python3.exe",
  "node.exe",
  "electron.exe"
]);

export function isGenericRuntimeExe(exe: string) {
  const key = exe.trim().toLowerCase();
  if (!key) return false;
  return GENERIC_RUNTIME_EXES.has(key.endsWith(".exe") ? key : `${key}.exe`);
}

export const GAME_CATALOG_OVERRIDES: GameCatalogOverride[] = [
  {
    matchExes: ["minecraft.exe", "minecraft.windows.exe"],
    name: "Minecraft",
    exes: ["minecraft.exe", "minecraft.windows.exe"],
    argMatchers: [
      { exe: "javaw.exe", includes: MINECRAFT_CLIENT_MARKERS },
      { exe: "java.exe", includes: MINECRAFT_CLIENT_MARKERS }
    ]
  }
];

export function applyGameCatalogOverrides(
  entries: GameCatalogEntry[]
): GameCatalogEntry[] {
  const next = entries.map((entry) => ({
    ...entry,
    exes: [...entry.exes],
    ...(entry.argMatchers ? { argMatchers: [...entry.argMatchers] } : {})
  }));

  for (const override of GAME_CATALOG_OVERRIDES) {
    const needles = new Set(
      override.matchExes.map((exe) => exe.trim().toLowerCase()).filter(Boolean)
    );
    const target = next.find((entry) =>
      entry.exes.some((exe) => needles.has(exe.toLowerCase()))
    );
    if (!target) continue;

    if (override.name) target.name = override.name;
    if (override.exes) {
      target.exes = override.exes.map((exe) => exe.trim().toLowerCase());
    }
    if (override.argMatchers) {
      target.argMatchers = override.argMatchers.map((matcher) => ({
        exe: matcher.exe.trim().toLowerCase(),
        includes: matcher.includes.map((s) => s.toLowerCase())
      }));
    }
  }

  return next;
}
