import { app, ipcMain } from "electron";
import { createHash, type Hash } from "crypto";
import { homedir } from "os";
import { basename, join, resolve, sep } from "path";
import { execFile, spawn } from "child_process";
import {
  createWriteStream,
  createReadStream,
  existsSync,
  mkdirSync,
  unlinkSync,
  renameSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  type WriteStream
} from "fs";
import { get as httpsGet, type RequestOptions } from "https";
import { type IncomingMessage } from "http";
import { URL } from "url";
import { dataDirectory } from "./desktopEntry";
import { quitConfirmed } from "./windows";

const ALLOWED_HOSTS = new Set(["proxy.mutualzz.com"]);
const MAX_REDIRECTS = 5;
const DOWNLOAD_IDLE_TIMEOUT_MS = 60_000;

export function initUpdaterHandlers() {
  ipcMain.handle("updater:get-version", () => {
    return getInstalledAppVersion();
  });

  ipcMain.handle("updater:get-platform", () => {
    return process.platform;
  });

  ipcMain.handle("updater:get-linux-package", () => {
    return detectLinuxPackage();
  });

  ipcMain.handle("updater:get-updater-version", () => {
    return getInstalledUpdaterVersion();
  });

  ipcMain.handle("updater:get-electron-version", () => {
    return getInstalledElectronVersion();
  });

  ipcMain.handle(
    "updater:get-save-path",
    (_event, version: string, url: string) => {
      const dir = updatesDir();
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

      const fromUrl = extensionFromUrl(url);
      const ext = fromUrl || "zip";

      return join(dir, `Mutualzz-${version}.${ext}`);
    }
  );

  ipcMain.handle(
    "updater:download",
    async (event, url: string, savePath: string, sha256: string) => {
      assertAllowedUrl(url);
      assertAllowedSavePath(savePath);

      if (!sha256 || typeof sha256 !== "string") {
        throw new Error("Missing sha256 for update download");
      }

      const expected = sha256.trim().toLowerCase();
      const partialPath = `${savePath}.partial`;

      if (existsSync(savePath)) unlinkSync(savePath);

      let hasher: Hash = createHash("sha256");
      let downloaded = 0;

      if (existsSync(partialPath)) {
        try {
          const existing = await hashFile(partialPath, hasher);
          if (existing > 0) {
            downloaded = existing;
          } else {
            unlinkSync(partialPath);
            hasher = createHash("sha256");
          }
        } catch {
          try {
            unlinkSync(partialPath);
          } catch {
            /* ignore */
          }
          hasher = createHash("sha256");
          downloaded = 0;
        }
      }

      return new Promise<{ path: string }>((resolvePromise, reject) => {
        let settled = false;
        let activeFile: WriteStream | null = null;

        const fail = (err: Error) => {
          if (settled) return;
          settled = true;
          activeFile?.destroy();
          activeFile = null;
          reject(err);
        };

        const succeed = () => {
          if (settled) return;
          settled = true;
          try {
            renameSync(partialPath, savePath);
            cleanupUpdateDir(savePath);
            resolvePromise({ path: savePath });
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)));
          }
        };

        const request = (
          currentUrl: string,
          redirectsLeft: number,
          rangeStart: number
        ) => {
          let parsed: URL;
          try {
            parsed = new URL(currentUrl);
          } catch {
            fail(new Error("Invalid update URL"));
            return;
          }

          if (parsed.protocol !== "https:") {
            fail(new Error("Update downloads must use HTTPS"));
            return;
          }

          if (!ALLOWED_HOSTS.has(parsed.hostname)) {
            fail(new Error(`Update host not allowed: ${parsed.hostname}`));
            return;
          }

          const headers: Record<string, string> = {};
          if (rangeStart > 0) {
            headers.Range = `bytes=${rangeStart}-`;
          }

          const options: RequestOptions = {
            protocol: parsed.protocol,
            hostname: parsed.hostname,
            port: parsed.port || undefined,
            path: `${parsed.pathname}${parsed.search}`,
            method: "GET",
            headers,
            timeout: DOWNLOAD_IDLE_TIMEOUT_MS
          };

          const clientRequest = httpsGet(options, (res: IncomingMessage) => {
            const status = res.statusCode ?? 0;

            if (
              status >= 300 &&
              status < 400 &&
              res.headers.location &&
              redirectsLeft > 0
            ) {
              const next = new URL(res.headers.location, currentUrl).toString();
              res.resume();
              request(next, redirectsLeft - 1, rangeStart);
              return;
            }

            if (rangeStart > 0 && status === 416) {
              res.resume();
              const actual = hasher.digest("hex");
              if (actual === expected) {
                succeed();
                return;
              }
              removeIfExists(partialPath);
              fail(
                new Error(
                  `Checksum mismatch: expected ${expected}, got ${actual}`
                )
              );
              return;
            }

            let append = rangeStart > 0 && status === 206;

            if (
              rangeStart > 0 &&
              status >= 200 &&
              status < 300 &&
              status !== 206
            ) {
              try {
                if (existsSync(partialPath)) unlinkSync(partialPath);
              } catch {
                /* ignore */
              }
              hasher = createHash("sha256");
              downloaded = 0;
              append = false;
            } else if (status < 200 || status >= 300) {
              res.resume();
              fail(new Error(`HTTP ${status}`));
              return;
            }

            if (
              append &&
              !contentRangeStartsAt(res.headers["content-range"], rangeStart)
            ) {
              res.resume();
              removeIfExists(partialPath);
              fail(new Error("Update download resumed at the wrong position"));
              return;
            }

            const contentLength = parseInt(
              res.headers["content-length"] ?? "0",
              10
            );
            const total =
              status === 206 && contentLength > 0
                ? downloaded + contentLength
                : contentLength > 0
                  ? contentLength
                  : 0;

            const startedAt = Date.now();
            const startedBytes = downloaded;
            const file = createWriteStream(partialPath, {
              flags: append ? "a" : "w"
            });
            activeFile = file;

            res.on("data", (chunk: Buffer) => {
              hasher.update(chunk);
              downloaded += chunk.length;
              const percent = total > 0 ? (downloaded / total) * 100 : 0;
              const elapsed = Math.max((Date.now() - startedAt) / 1000, 0.001);
              const bps = (downloaded - startedBytes) / elapsed;
              event.sender.send("updater:download-progress", {
                percent,
                downloaded,
                total,
                bytesPerSecond: bps
              });
            });

            res.pipe(file);

            file.on("finish", () => {
              file.close((err) => {
                if (err) {
                  fail(err);
                  return;
                }

                const actual = hasher.digest("hex");
                if (actual !== expected) {
                  try {
                    if (existsSync(partialPath)) unlinkSync(partialPath);
                  } catch {
                    /* ignore */
                  }
                  fail(
                    new Error(
                      `Checksum mismatch: expected ${expected}, got ${actual}`
                    )
                  );
                  return;
                }

                succeed();
              });
            });

            file.on("error", (err) => {
              file.destroy();
              fail(err);
            });

            res.on("error", fail);
          });
          clientRequest.on("error", fail);
          clientRequest.on("timeout", () => {
            clientRequest.destroy(new Error("Update download timed out"));
          });
        };

        request(url, MAX_REDIRECTS, downloaded);
      });
    }
  );

  ipcMain.handle(
    "updater:restartForUpdate",
    async (
      _event,
      updatePath: string,
      version: string,
      electronVersion?: string,
      updaterVersion?: string
    ) => {
      assertAllowedSavePath(updatePath);

      const updaterPath = getUpdaterPath();
      if (!existsSync(updaterPath)) {
        throw new Error(`Updater binary not found: ${updaterPath}`);
      }

      const pending = {
        version,
        artifact: basename(updatePath),
        electron_version: electronVersion ?? null,
        updater_version: updaterVersion ?? null
      };

      writeFileSync(
        join(updaterDataDir(), "pending-restart.json"),
        JSON.stringify(pending)
      );

      await startUpdater();

      quitConfirmed();
    }
  );
}

function updatesDir() {
  return join(updaterDataDir(), "packages");
}

function cleanupUpdateDir(keepPath: string) {
  const dir = updatesDir();
  if (!existsSync(dir)) return;
  try {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (full === keepPath || full === `${keepPath}.partial`) continue;
      try {
        unlinkSync(full);
      } catch {
        /* ignore */
      }
    }
  } catch {
    /* ignore */
  }
}

function removeIfExists(path: string) {
  try {
    if (existsSync(path)) unlinkSync(path);
  } catch {
    return;
  }
}

function contentRangeStartsAt(
  header: string | undefined,
  start: number
): boolean {
  const match = /^bytes (\d+)-/.exec(header?.trim() ?? "");
  return match !== null && Number(match[1]) === start;
}

function hashFile(path: string, hasher: Hash): Promise<number> {
  return new Promise((resolve, reject) => {
    let total = 0;
    const stream = createReadStream(path);
    stream.on("data", (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      hasher.update(buf);
      total += buf.length;
    });
    stream.on("end", () => resolve(total));
    stream.on("error", reject);
  });
}

function assertAllowedSavePath(savePath: string) {
  const allowedRoot = resolve(updatesDir());
  const resolved = resolve(savePath);
  if (resolved !== allowedRoot && !resolved.startsWith(allowedRoot + sep)) {
    throw new Error("Update path is outside the allowed directory");
  }
}

function assertAllowedUrl(url: string) {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:") {
    throw new Error("Update downloads must use HTTPS");
  }
  if (!ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error(`Update host not allowed: ${parsed.hostname}`);
  }
}

function extensionFromUrl(url: string): string | null {
  try {
    const pathname = new URL(url).pathname;
    const base = pathname.split("/").pop() ?? "";
    const dot = base.lastIndexOf(".");
    if (dot <= 0) return null;
    return base.slice(dot + 1);
  } catch {
    return null;
  }
}

export function startUpdater(args: string[] = []): Promise<void> {
  if (process.platform === "darwin") {
    const bundlePath = resolve(process.execPath, "..", "..", "..");
    return new Promise((resolvePromise, reject) => {
      execFile(
        "/usr/bin/open",
        ["-n", bundlePath, "--args", ...args],
        (error) => (error ? reject(error) : resolvePromise())
      );
    });
  }

  const child = spawn(getUpdaterPath(), args, {
    detached: true,
    stdio: "ignore"
  });
  return new Promise((resolvePromise, reject) => {
    child.once("spawn", () => {
      child.unref();
      resolvePromise();
    });
    child.once("error", reject);
  });
}

export function getUpdaterPath(): string {
  if (process.platform === "win32") {
    const dataRoot = join(updaterDataDir(), "Update.exe");
    if (existsSync(dataRoot)) return dataRoot;

    const dir = join(process.execPath, "..");
    const updateExe = join(dir, "Update.exe");
    if (existsSync(updateExe)) return updateExe;
    return join(dir, "updater.exe");
  }

  if (process.platform === "darwin") {
    return join(process.execPath, "..", "Mutualzz");
  }

  return join(process.execPath, "..", "updater");
}

export function updaterDataDir(): string {
  if (process.platform === "win32") {
    return join(
      process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local"),
      "Mutualzz"
    );
  }
  if (process.platform === "darwin") {
    return join(homedir(), "Library", "Application Support", "Mutualzz");
  }
  return join(dataDirectory(), "Mutualzz");
}

function getInstalledElectronVersion(): string | null {
  const dataFile = join(updaterDataDir(), "electron-version.txt");
  if (existsSync(dataFile)) {
    const version = readFileSync(dataFile, "utf8").trim();
    if (version) return version;
  }

  const bundled = join(process.resourcesPath, "electron-runtime-version.txt");
  if (existsSync(bundled)) {
    const version = readFileSync(bundled, "utf8").trim();
    if (version) return version;
  }

  return null;
}

function readVersionFile(path: string): string | null {
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8").trim() || null;
}

export function getInstalledUpdaterVersion(): string | null {
  const recorded = readVersionFile(
    join(updaterDataDir(), "updater-version.txt")
  );
  const bundled = readVersionFile(
    join(process.resourcesPath, "updater-runtime-version.txt")
  );
  if (process.platform === "win32") return recorded ?? bundled;
  return bundled ?? recorded;
}

export function getInstalledAppVersion(): string {
  const dataFile = join(updaterDataDir(), "version.txt");
  if (existsSync(dataFile)) {
    const version = readFileSync(dataFile, "utf8").trim();
    if (version) return version;
  }

  const bundled = join(process.resourcesPath, "app-version.txt");
  if (existsSync(bundled)) {
    const version = readFileSync(bundled, "utf8").trim();
    if (version) return version;
  }

  return app.getVersion();
}

export function detectLinuxPackage(): "appimage" | "debian" | "rpm" | "pacman" {
  if (process.platform !== "linux") return "appimage";
  if (process.env.APPIMAGE) return "appimage";

  let osRelease: string;
  try {
    osRelease = readFileSync("/etc/os-release", "utf8");
  } catch {
    return "appimage";
  }

  let id = "";
  let idLike = "";
  for (const line of osRelease.split("\n")) {
    if (line.startsWith("ID="))
      id = line.slice(3).replace(/"/g, "").toLowerCase();
    if (line.startsWith("ID_LIKE="))
      idLike = line.slice(8).replace(/"/g, "").toLowerCase();
  }

  const haystack = `${id} ${idLike}`;

  const archIds = [
    "arch",
    "archarm",
    "manjaro",
    "endeavouros",
    "garuda",
    "cachyos",
    "artix",
    "archcraft",
    "arcolinux"
  ];
  if (archIds.includes(id) || haystack.includes("arch")) return "pacman";

  const rpmIds = [
    "fedora",
    "rhel",
    "centos",
    "rocky",
    "almalinux",
    "ol",
    "opensuse",
    "opensuse-tumbleweed",
    "opensuse-leap",
    "sles",
    "mageia",
    "nobara"
  ];
  if (
    rpmIds.includes(id) ||
    haystack
      .split(/\s+/)
      .some((token) => ["fedora", "rhel", "centos", "suse"].includes(token))
  ) {
    return "rpm";
  }

  const debianIds = [
    "debian",
    "ubuntu",
    "linuxmint",
    "pop",
    "elementary",
    "zorin",
    "kali",
    "raspbian",
    "neon",
    "tails"
  ];
  if (
    debianIds.includes(id) ||
    haystack.includes("debian") ||
    haystack.includes("ubuntu")
  ) {
    return "debian";
  }

  return "appimage";
}
