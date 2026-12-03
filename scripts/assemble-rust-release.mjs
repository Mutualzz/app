import { createHash } from "crypto";
import archiver from "archiver";
import {
  cpSync,
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from "fs";
import { dirname, join, relative, resolve, sep } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const appDir = resolve(__dirname, "..");
const rustDir = resolve(appDir, "..", "..", "rust");
const releaseDir = join(appDir, "release-rust");
const stagingDir = join(releaseDir, "staging");

const WINDOWS_TARGET = "x86_64-pc-windows-msvc";

function sha256(filePath) {
  return new Promise((resolvePromise, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolvePromise(hash.digest("hex")));
    stream.on("error", reject);
  });
}

function walkFiles(rootDir) {
  const files = [];
  for (const name of readdirSync(rootDir)) {
    const fullPath = join(rootDir, name);
    if (statSync(fullPath).isDirectory()) {
      files.push(...walkFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

function zipDirectory(sourceDir, outPath) {
  const absoluteSource = resolve(sourceDir);
  return new Promise((resolvePromise, reject) => {
    const output = createWriteStream(resolve(outPath));
    const archive = archiver("zip", { zlib: { level: 9 } });
    output.on("close", () => resolvePromise());
    output.on("error", reject);
    archive.on("error", reject);
    archive.on("warning", reject);
    archive.pipe(output);
    for (const filePath of walkFiles(absoluteSource)) {
      const entryName = relative(absoluteSource, filePath).split(sep).join("/");
      archive.file(filePath, { name: entryName });
    }
    void archive.finalize();
  });
}

function readRustVersion() {
  const manifest = readFileSync(join(rustDir, "Cargo.toml"), "utf8");
  const workspacePackage = manifest.split(/^\[workspace\.package\]$/m)[1];
  const version = workspacePackage?.match(/^version\s*=\s*"([^"]+)"/m)?.[1];
  if (!version) {
    throw new Error("No [workspace.package] version in rust/Cargo.toml");
  }
  return version;
}

function readUpdaterVersion() {
  const path = join(appDir, "resources", "updater-version.txt");
  const version = existsSync(path) ? readFileSync(path, "utf8").trim() : "";
  if (!version) {
    throw new Error("resources/updater-version.txt is missing or empty");
  }
  return version;
}

function findWindowsExecutable() {
  const candidates = [
    process.env.MUTUALZZ_RUST_EXE,
    join(rustDir, "target", WINDOWS_TARGET, "release", "mutualzz.exe"),
    join(rustDir, "target", "release", "mutualzz.exe")
  ].filter(Boolean);
  const executable = candidates.find((candidate) => existsSync(candidate));
  if (!executable) {
    throw new Error(
      `mutualzz.exe not found, looked in:\n${candidates.join("\n")}`
    );
  }
  return executable;
}

function requireFile(path, description) {
  if (!existsSync(path)) {
    throw new Error(`${description} missing: ${path}`);
  }
  return path;
}

async function assembleWindows(version, updaterVersion) {
  const resourcesDir = join(stagingDir, "resources");
  mkdirSync(resourcesDir, { recursive: true });
  cpSync(findWindowsExecutable(), join(stagingDir, "mutualzz.exe"));
  cpSync(
    requireFile(join(appDir, "resources", "Update.exe"), "Update.exe"),
    join(stagingDir, "Update.exe")
  );
  writeFileSync(join(resourcesDir, "app-version.txt"), version);
  writeFileSync(
    join(resourcesDir, "updater-runtime-version.txt"),
    updaterVersion
  );

  const packagePath = join(releaseDir, `Mutualzz-rust-win-x64-${version}.zip`);
  await zipDirectory(stagingDir, packagePath);
  return { packagePath };
}

async function main() {
  const platform = process.argv[2];
  if (platform !== "win") {
    console.error("Usage: node assemble-rust-release.mjs win");
    process.exit(1);
  }

  rmSync(releaseDir, { recursive: true, force: true });
  mkdirSync(stagingDir, { recursive: true });

  const version = readRustVersion();
  const updaterVersion = readUpdaterVersion();
  const artifacts = await assembleWindows(version, updaterVersion);
  rmSync(stagingDir, { recursive: true, force: true });

  const checksums = {};
  for (const [key, filePath] of Object.entries(artifacts)) {
    checksums[key] = await sha256(filePath);
  }

  writeFileSync(join(releaseDir, "app-version.txt"), version);
  writeFileSync(join(releaseDir, "updater-version.txt"), updaterVersion);
  writeFileSync(
    join(releaseDir, "manifest.json"),
    JSON.stringify(
      {
        runtime: "rust",
        version,
        platform,
        updaterVersion,
        artifacts,
        checksums
      },
      null,
      2
    )
  );

  console.log("Assembled Rust release for", platform, version);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
