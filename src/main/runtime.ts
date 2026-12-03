import { app, ipcMain, net, type WebContents } from "electron";
import { execFile, spawn } from "child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync
} from "fs";
import { join } from "path";
import { promisify } from "util";
import {
  detectLinuxPackage,
  getInstalledAppVersion,
  getInstalledUpdaterVersion,
  getUpdaterPath,
  updaterDataDir
} from "./updater";
import { clampZoomLevel, readSavedZoomLevel, saveZoomLevel } from "./zoom";

export type RuntimeName = "electron" | "rust";

export type SwitchBlockReason =
  | "unpackaged"
  | "updater-missing"
  | "updater-too-old"
  | "no-rust-build"
  | "missing-libraries";

export type LinuxInstall =
  | { kind: "automatic"; packages: string[]; command: string }
  | { kind: "manual"; packages: string[]; command: string | null };

export type LinuxInstallStatus =
  | "installed"
  | "cancelled"
  | "manual"
  | "failed";

export interface RuntimeInfo {
  current: "electron";
  active: RuntimeName;
  canSwitch: boolean;
  reason: SwitchBlockReason | null;
  missingLinuxLibraries: string[];
  linuxInstall: LinuxInstall | null;
}

type LinuxFamily = "debian" | "fedora" | "arch" | "suse";

interface LinuxPackageManager {
  executable: string;
  installArguments: string[];
  packages: string[];
}

interface RustPlatformAsset {
  packageUrl?: string;
  packageSha256?: string;
}

const LATEST_RUST_JSON_URL =
  "https://proxy.mutualzz.com/releases/rust/latest-rust.json";
const MINIMUM_UPDATER_VERSION = [3, 0, 0];
const MANIFEST_TIMEOUT_MS = 10_000;
const MANIFEST_CACHE_MS = 5 * 60_000;
const MAX_HANDOFF_BYTES = 2 * 1024 * 1024;
const QUIT_CONFIRM_TIMEOUT_MS = 5_000;
const HANDOFF_SCHEMA_VERSION = 1;
const LAUNCHED_BY_UPDATER_VARIABLE = "MUTUALZZ_LAUNCHED_BY_UPDATER";
const REQUIRED_LINUX_LIBRARIES = [
  "libwebkit2gtk-4.1.so.0",
  "libgtk-3.so.0",
  "libgstreamer-1.0.so.0",
  "libgstapp-1.0.so.0",
  "libgstvideo-1.0.so.0"
];
const LDCONFIG_PATHS = [
  "/usr/sbin/ldconfig",
  "/sbin/ldconfig",
  "/usr/bin/ldconfig"
];
const PKEXEC_PATH = "/usr/bin/pkexec";
const PKEXEC_NOT_AUTHORIZED = 126;
const PKEXEC_NO_AGENT = 127;
const OS_RELEASE_PATHS = ["/etc/os-release", "/usr/lib/os-release"];
const OSTREE_BOOTED_PATH = "/run/ostree-booted";
const IMMUTABLE_DISTRO_IDS = ["nixos", "steamos"];
const LINUX_FAMILIES: Record<string, LinuxFamily> = {
  debian: "debian",
  ubuntu: "debian",
  fedora: "fedora",
  arch: "arch",
  opensuse: "suse",
  suse: "suse",
  "opensuse-tumbleweed": "suse",
  "opensuse-leap": "suse"
};
const LINUX_PACKAGE_MANAGERS: Record<LinuxFamily, LinuxPackageManager> = {
  debian: {
    executable: "/usr/bin/apt-get",
    installArguments: ["install", "-y"],
    packages: [
      "libwebkit2gtk-4.1-0",
      "gstreamer1.0-plugins-base",
      "gstreamer1.0-plugins-good",
      "gstreamer1.0-libav"
    ]
  },
  fedora: {
    executable: "/usr/bin/dnf",
    installArguments: ["install", "-y"],
    packages: [
      "webkit2gtk4.1",
      "gstreamer1-plugins-base",
      "gstreamer1-plugins-good",
      "gstreamer1-plugin-libav"
    ]
  },
  arch: {
    executable: "/usr/bin/pacman",
    installArguments: ["-S", "--needed", "--noconfirm"],
    packages: [
      "webkit2gtk-4.1",
      "gst-plugins-base",
      "gst-plugins-good",
      "gst-libav"
    ]
  },
  suse: {
    executable: "/usr/bin/zypper",
    installArguments: ["--non-interactive", "install"],
    packages: [
      "libwebkit2gtk-4_1-0",
      "gstreamer-plugins-base",
      "gstreamer-plugins-good",
      "gstreamer-plugins-libav"
    ]
  }
};

let installingLinuxLibraries = false;

let rustBuildCache: { available: boolean; checkedAt: number } | null = null;

export function initRuntimeHandlers() {
  ipcMain.handle("runtime:get-info", () => getRuntimeInfo());

  ipcMain.handle("runtime:take-handoff", (event) => takeHandoff(event.sender));

  ipcMain.handle("runtime:install-linux-libraries", () =>
    installLinuxLibraries()
  );

  ipcMain.handle(
    "runtime:switch",
    (_event, target: unknown, handoffValues: unknown) =>
      switchRuntime(target, handoffValues)
  );
}

function readActiveRuntime(): RuntimeName {
  try {
    const value = readFileSync(join(updaterDataDir(), "runtime.txt"), "utf8")
      .trim()
      .toLowerCase();
    return value === "rust" ? "rust" : "electron";
  } catch {
    return "electron";
  }
}

function hasPendingSwitchToRust(): boolean {
  try {
    const pending = JSON.parse(
      readFileSync(join(updaterDataDir(), "pending-runtime.json"), "utf8")
    ) as { runtime?: unknown };
    return pending.runtime === "rust";
  } catch {
    return false;
  }
}

export function shouldHandOffToUpdater(): boolean {
  const launchedByUpdater = Boolean(process.env[LAUNCHED_BY_UPDATER_VARIABLE]);
  delete process.env[LAUNCHED_BY_UPDATER_VARIABLE];
  if (launchedByUpdater || !app.isPackaged) return false;
  if (readActiveRuntime() !== "rust" && !hasPendingSwitchToRust()) return false;
  return existsSync(getUpdaterPath());
}

export function handOffToUpdater(onFailure: () => void) {
  const links = process.argv.filter((argument) =>
    argument.startsWith("mutualzz://")
  );
  const child = spawn(getUpdaterPath(), links, {
    detached: true,
    stdio: "ignore"
  });
  child.once("spawn", () => {
    child.unref();
    app.exit(0);
  });
  child.once("error", (error) => {
    console.error("Could not hand off to the updater:", error);
    onFailure();
  });
}

function isAtLeast(version: string | null, minimum: number[]): boolean {
  if (!version) return false;
  const parts = version.trim().split(/[-+]/)[0].split(".").map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) {
    return false;
  }
  for (let i = 0; i < minimum.length; i++) {
    if (parts[i] !== minimum[i]) return parts[i] > minimum[i];
  }
  return true;
}

function rustAssetForPlatform(manifest: unknown): RustPlatformAsset | null {
  if (!manifest || typeof manifest !== "object") return null;
  const platforms = manifest as Record<
    string,
    Record<string, unknown> | undefined
  >;
  let asset: unknown;
  if (process.platform === "win32") asset = platforms.win?.x64;
  else if (process.platform === "darwin") asset = platforms.osx?.universal;
  else if (process.platform === "linux") {
    const linux = platforms.linux;
    asset = linux?.[detectLinuxPackage()] ?? linux?.appimage ?? linux?.debian;
  }
  return asset && typeof asset === "object"
    ? (asset as RustPlatformAsset)
    : null;
}

async function hasRustBuild(): Promise<boolean> {
  if (
    rustBuildCache &&
    Date.now() - rustBuildCache.checkedAt < MANIFEST_CACHE_MS
  ) {
    return rustBuildCache.available;
  }
  let available = false;
  try {
    const response = await net.fetch(LATEST_RUST_JSON_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(MANIFEST_TIMEOUT_MS)
    });
    if (response.ok) {
      const asset = rustAssetForPlatform(await response.json());
      available = Boolean(asset?.packageUrl && asset?.packageSha256);
    }
  } catch (error) {
    console.error("Could not read the Rust manifest:", error);
    return false;
  }
  rustBuildCache = { available, checkedAt: Date.now() };
  return available;
}

async function findMissingLinuxLibraries(): Promise<string[]> {
  if (process.platform !== "linux") return [];
  const ldconfig = LDCONFIG_PATHS.find((path) => existsSync(path));
  if (!ldconfig) return [];
  try {
    const { stdout } = await promisify(execFile)(ldconfig, ["-p"], {
      maxBuffer: 16 * 1024 * 1024
    });
    const known = new Set(
      stdout
        .split("\n")
        .map((line) => line.trim().split(" ")[0])
        .filter(Boolean)
    );
    return REQUIRED_LINUX_LIBRARIES.filter((library) => !known.has(library));
  } catch (error) {
    console.error("Could not list shared libraries:", error);
    return [];
  }
}

function readOsRelease(): Record<string, string> {
  for (const path of OS_RELEASE_PATHS) {
    try {
      const fields: Record<string, string> = {};
      for (const line of readFileSync(path, "utf8").split("\n")) {
        const match = /^([A-Z_]+)=(.*)$/.exec(line.trim());
        if (!match) continue;
        fields[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
      }
      return fields;
    } catch {
      continue;
    }
  }
  return {};
}

function detectLinuxFamily(): LinuxFamily | null {
  const osRelease = readOsRelease();
  const distroId = (osRelease.ID ?? "").toLowerCase();
  if (existsSync(OSTREE_BOOTED_PATH)) return null;
  if (IMMUTABLE_DISTRO_IDS.includes(distroId)) return null;
  const candidates = [
    distroId,
    ...(osRelease.ID_LIKE ?? "").toLowerCase().split(/\s+/)
  ];
  const known = candidates.find((candidate) =>
    Object.hasOwn(LINUX_FAMILIES, candidate)
  );
  return known ? LINUX_FAMILIES[known] : null;
}

function displayCommand(manager: LinuxPackageManager): string {
  return [
    "sudo",
    manager.executable.split("/").pop(),
    ...manager.installArguments,
    ...manager.packages
  ].join(" ");
}

function linuxInstallFor(missingLibraries: string[]): LinuxInstall | null {
  if (process.platform !== "linux" || missingLibraries.length === 0) {
    return null;
  }
  const family = detectLinuxFamily();
  if (!family) {
    return { kind: "manual", packages: missingLibraries, command: null };
  }
  const manager = LINUX_PACKAGE_MANAGERS[family];
  const command = displayCommand(manager);
  if (!existsSync(PKEXEC_PATH) || !existsSync(manager.executable)) {
    return { kind: "manual", packages: manager.packages, command };
  }
  return { kind: "automatic", packages: manager.packages, command };
}

function runPkexec(manager: LinuxPackageManager): Promise<number | null> {
  return new Promise((resolve) => {
    const child = spawn(
      PKEXEC_PATH,
      [manager.executable, ...manager.installArguments, ...manager.packages],
      { stdio: "ignore", shell: false }
    );
    child.once("error", (error) => {
      console.error("Could not start pkexec:", error);
      resolve(null);
    });
    child.once("exit", (code) => resolve(code));
  });
}

async function installLinuxLibraries(): Promise<{
  status: LinuxInstallStatus;
  info: RuntimeInfo;
}> {
  const before = await getRuntimeInfo();
  if (installingLinuxLibraries) return { status: "failed", info: before };
  if (!before.linuxInstall) return { status: "installed", info: before };
  const family = detectLinuxFamily();
  if (before.linuxInstall.kind !== "automatic" || !family) {
    return { status: "manual", info: before };
  }
  installingLinuxLibraries = true;
  let exitCode: number | null;
  try {
    exitCode = await runPkexec(LINUX_PACKAGE_MANAGERS[family]);
  } finally {
    installingLinuxLibraries = false;
  }
  const after = await getRuntimeInfo();
  if (exitCode === PKEXEC_NOT_AUTHORIZED) {
    return { status: "cancelled", info: after };
  }
  if (exitCode === PKEXEC_NO_AGENT || exitCode === null) {
    return { status: "manual", info: after };
  }
  if (exitCode !== 0 || after.missingLinuxLibraries.length > 0) {
    return { status: "failed", info: after };
  }
  return { status: "installed", info: after };
}

export async function getRuntimeInfo(): Promise<RuntimeInfo> {
  const [missingLinuxLibraries, rustBuild] = await Promise.all([
    findMissingLinuxLibraries(),
    hasRustBuild()
  ]);
  let reason: SwitchBlockReason | null = null;
  if (!app.isPackaged) reason = "unpackaged";
  else if (!existsSync(getUpdaterPath())) reason = "updater-missing";
  else if (!isAtLeast(getInstalledUpdaterVersion(), MINIMUM_UPDATER_VERSION)) {
    reason = "updater-too-old";
  } else if (!rustBuild) reason = "no-rust-build";
  else if (missingLinuxLibraries.length > 0) reason = "missing-libraries";
  return {
    current: "electron",
    active: readActiveRuntime(),
    canSwitch: reason === null,
    reason,
    missingLinuxLibraries,
    linuxInstall: linuxInstallFor(missingLinuxLibraries)
  };
}

function takeHandoff(sender: WebContents): Record<string, unknown> | null {
  const handoffPath = join(updaterDataDir(), "runtime-handoff.json");
  if (!existsSync(handoffPath)) return null;
  let raw: string;
  try {
    raw = readFileSync(handoffPath, "utf8");
    renameSync(handoffPath, `${handoffPath}.imported`);
  } catch (error) {
    console.error("Could not take the runtime handoff:", error);
    removeQuietly(handoffPath);
    return null;
  }
  if (Buffer.byteLength(raw) > MAX_HANDOFF_BYTES) return null;
  let handoff: {
    schemaVersion?: unknown;
    from?: { runtime?: unknown };
    to?: unknown;
    values?: unknown;
    main?: { zoomLevel?: unknown };
  };
  try {
    handoff = JSON.parse(raw);
  } catch {
    return null;
  }
  if (
    handoff?.schemaVersion !== HANDOFF_SCHEMA_VERSION ||
    handoff.from?.runtime !== "rust" ||
    handoff.to !== "electron"
  ) {
    return null;
  }
  const zoomLevel = handoff.main?.zoomLevel;
  if (typeof zoomLevel === "number" && Number.isFinite(zoomLevel)) {
    const level = clampZoomLevel(zoomLevel);
    saveZoomLevel(level);
    sender.setZoomLevel(level);
  }
  const values = handoff.values;
  return values && typeof values === "object" && !Array.isArray(values)
    ? (values as Record<string, unknown>)
    : null;
}

function writeAtomically(path: string, contents: string) {
  const temporary = `${path}.tmp`;
  writeFileSync(temporary, contents);
  renameSync(temporary, path);
}

function removeQuietly(path: string) {
  try {
    unlinkSync(path);
  } catch {
    /* already gone */
  }
}

function waitForQuit(): Promise<boolean> {
  return new Promise((resolvePromise) => {
    const onWillQuit = () => {
      clearTimeout(timer);
      resolvePromise(true);
    };
    const timer = setTimeout(() => {
      app.off("will-quit", onWillQuit);
      resolvePromise(false);
    }, QUIT_CONFIRM_TIMEOUT_MS);
    app.once("will-quit", onWillQuit);
  });
}

async function switchRuntime(target: unknown, handoffValues: unknown) {
  if (target !== "rust") throw new Error("Unsupported runtime target");
  if (
    !handoffValues ||
    typeof handoffValues !== "object" ||
    Array.isArray(handoffValues)
  ) {
    throw new Error("Handoff values must be an object");
  }

  const info = await getRuntimeInfo();
  if (!info.canSwitch) throw new Error(`Cannot switch: ${info.reason}`);

  const handoff = JSON.stringify({
    schemaVersion: HANDOFF_SCHEMA_VERSION,
    writtenAt: new Date().toISOString(),
    from: { runtime: "electron", version: getInstalledAppVersion() },
    to: target,
    values: handoffValues,
    main: { zoomLevel: readSavedZoomLevel() }
  });
  if (Buffer.byteLength(handoff) > MAX_HANDOFF_BYTES) {
    throw new Error("Handoff is too large");
  }

  const dataDir = updaterDataDir();
  mkdirSync(dataDir, { recursive: true });
  const handoffPath = join(dataDir, "runtime-handoff.json");
  const pendingPath = join(dataDir, "pending-runtime.json");
  writeAtomically(handoffPath, handoff);
  writeAtomically(
    pendingPath,
    JSON.stringify({ runtime: target, action: "switch", pid: process.pid })
  );

  try {
    const child = spawn(getUpdaterPath(), [], {
      detached: true,
      stdio: "ignore"
    });
    await new Promise<void>((resolvePromise, reject) => {
      child.once("spawn", () => {
        child.unref();
        resolvePromise();
      });
      child.once("error", reject);
    });
  } catch (error) {
    removeQuietly(pendingPath);
    removeQuietly(handoffPath);
    throw error;
  }

  const quitting = waitForQuit();
  app.quit();
  if (!(await quitting)) {
    removeQuietly(pendingPath);
    throw new Error("Quit was cancelled");
  }
}
