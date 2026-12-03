import { execFileSync } from "child_process";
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
  chmodSync,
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
const LINUX_TARGET = "x86_64-unknown-linux-gnu";
const MAC_TARGETS = ["aarch64-apple-darwin", "x86_64-apple-darwin"];
const MAC_MINIMUM_SYSTEM_VERSION = "12.0";
const MAC_BUNDLE_IDENTIFIER = "com.mutualzz.app";
const MAC_ENTITLEMENTS = join(appDir, "build", "entitlements.rust.mac.plist");
const MAC_DMG_BACKGROUND = join(appDir, "build", "dmg-background.tiff");
const MAC_USAGE_DESCRIPTIONS = {
  NSCameraUsageDescription:
    "Application requests access to the device's camera.",
  NSMicrophoneUsageDescription:
    "Application requests access to the device's microphone.",
  NSAudioCaptureUsageDescription:
    "Application requests access to capture system audio for screen sharing.",
  NSScreenCaptureDescription:
    "Application requests access to record your screen for voice channel screen sharing."
};
const EXECUTABLE_MODE = 0o755;
const LINUX_WRAPPER = [
  "#!/bin/sh",
  'DIR="$(dirname "$(readlink -f "$0")")"',
  'exec "$DIR/updater" "$@"',
  ""
].join("\n");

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
      archive.file(filePath, {
        name: entryName,
        mode: statSync(filePath).mode & 0o777
      });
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

function findExecutable(target, fileName) {
  const candidates = [
    process.env.MUTUALZZ_RUST_EXE,
    join(rustDir, "target", target, "release", fileName),
    join(rustDir, "target", "release", fileName)
  ].filter(Boolean);
  const executable = candidates.find((candidate) => existsSync(candidate));
  if (!executable) {
    throw new Error(
      `${fileName} not found, looked in:\n${candidates.join("\n")}`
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

function writeVersionResources(version, updaterVersion) {
  const resourcesDir = join(stagingDir, "resources");
  mkdirSync(resourcesDir, { recursive: true });
  writeFileSync(join(resourcesDir, "app-version.txt"), version);
  writeFileSync(
    join(resourcesDir, "updater-runtime-version.txt"),
    updaterVersion
  );
}

async function assembleWindows(version, updaterVersion) {
  writeVersionResources(version, updaterVersion);
  cpSync(
    findExecutable(WINDOWS_TARGET, "mutualzz.exe"),
    join(stagingDir, "mutualzz.exe")
  );
  cpSync(
    requireFile(join(appDir, "resources", "Update.exe"), "Update.exe"),
    join(stagingDir, "Update.exe")
  );

  const packagePath = join(releaseDir, `Mutualzz-rust-win-x64-${version}.zip`);
  await zipDirectory(stagingDir, packagePath);
  return { packagePath };
}

async function assembleLinux(version, updaterVersion) {
  writeVersionResources(version, updaterVersion);
  const binaries = [
    [findExecutable(LINUX_TARGET, "mutualzz"), "mutualzz-bin"],
    [requireFile(join(appDir, "resources", "updater"), "updater"), "updater"]
  ];
  for (const [source, name] of binaries) {
    cpSync(source, join(stagingDir, name));
    chmodSync(join(stagingDir, name), EXECUTABLE_MODE);
  }
  writeFileSync(join(stagingDir, "mutualzz"), LINUX_WRAPPER, {
    mode: EXECUTABLE_MODE
  });

  const packagePath = join(
    releaseDir,
    `Mutualzz-rust-linux-x64-${version}.zip`
  );
  await zipDirectory(stagingDir, packagePath);
  return { packagePath };
}

function escapeXml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function plistValue(value, indent) {
  if (typeof value === "boolean") return `${indent}<${value}/>`;
  if (Array.isArray(value)) {
    const items = value.map((item) => plistValue(item, `${indent}  `));
    return [`${indent}<array>`, ...items, `${indent}</array>`].join("\n");
  }
  if (typeof value === "object") {
    const entries = Object.entries(value).flatMap(([key, entry]) => [
      `${indent}  <key>${escapeXml(key)}</key>`,
      plistValue(entry, `${indent}  `)
    ]);
    return [`${indent}<dict>`, ...entries, `${indent}</dict>`].join("\n");
  }
  return `${indent}<string>${escapeXml(String(value))}</string>`;
}

function macInfoPlist(version) {
  const properties = {
    CFBundleDevelopmentRegion: "en",
    CFBundleDisplayName: "Mutualzz",
    CFBundleExecutable: "Mutualzz",
    CFBundleIconFile: "icon",
    CFBundleIdentifier: MAC_BUNDLE_IDENTIFIER,
    CFBundleInfoDictionaryVersion: "6.0",
    CFBundleName: "Mutualzz",
    CFBundlePackageType: "APPL",
    CFBundleShortVersionString: version,
    CFBundleVersion: version,
    CFBundleURLTypes: [
      { CFBundleURLName: "Mutualzz", CFBundleURLSchemes: ["mutualzz"] }
    ],
    LSApplicationCategoryType: "public.app-category.social-networking",
    LSMinimumSystemVersion: MAC_MINIMUM_SYSTEM_VERSION,
    NSHighResolutionCapable: true,
    NSPrincipalClass: "NSApplication",
    NSSupportsAutomaticGraphicsSwitching: true,
    ...MAC_USAGE_DESCRIPTIONS
  };
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    plistValue(properties, ""),
    "</plist>",
    ""
  ].join("\n");
}

function requireEnvironment(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

function run(command, args) {
  execFileSync(command, args, { stdio: "inherit" });
}

function signMacCode(identity, path) {
  run("codesign", [
    "--sign",
    identity,
    "--options",
    "runtime",
    "--timestamp",
    "--entitlements",
    MAC_ENTITLEMENTS,
    "--force",
    path
  ]);
}

function zipMacApp(appPath, outPath) {
  run("ditto", [
    "-c",
    "-k",
    "--norsrc",
    "--noextattr",
    "--keepParent",
    appPath,
    outPath
  ]);
}

function notarizeMacApp(appPath) {
  const submissionZip = join(releaseDir, "notarize.zip");
  zipMacApp(appPath, submissionZip);
  run("xcrun", [
    "notarytool",
    "submit",
    submissionZip,
    "--apple-id",
    requireEnvironment("APPLE_ID"),
    "--password",
    requireEnvironment("APPLE_APP_SPECIFIC_PASSWORD"),
    "--team-id",
    requireEnvironment("APPLE_TEAM_ID"),
    "--wait"
  ]);
  rmSync(submissionZip, { force: true });
  run("xcrun", ["stapler", "staple", appPath]);
}

function buildMacDmg(appPath, outPath) {
  const settingsPath = join(releaseDir, "dmg-settings.json");
  writeFileSync(
    settingsPath,
    JSON.stringify({
      title: "Mutualzz",
      icon: join(appDir, "resources", "icons", "icon.icns"),
      background: requireFile(MAC_DMG_BACKGROUND, "dmg-background.tiff"),
      "icon-size": 80,
      "text-size": 12,
      window: {
        position: { x: 400, y: 100 },
        size: { width: 540, height: 380 }
      },
      format: "UDZO",
      contents: [
        { x: 130, y: 220, type: "file", path: appPath },
        { x: 410, y: 220, type: "link", path: "/Applications" }
      ]
    })
  );
  run("python3", ["-m", "dmgbuild", "-s", settingsPath, "Mutualzz", outPath]);
  rmSync(settingsPath, { force: true });
}

async function assembleMac(version, updaterVersion) {
  const identity = requireEnvironment("APPLE_SIGNING_IDENTITY");
  const appPath = join(stagingDir, "Mutualzz.app");
  const contentsDir = join(appPath, "Contents");
  const macosDir = join(contentsDir, "MacOS");
  const resourcesDir = join(contentsDir, "Resources");
  mkdirSync(macosDir, { recursive: true });
  mkdirSync(resourcesDir, { recursive: true });

  const appBinary = join(macosDir, "MutualzzApp");
  const updaterBinary = join(macosDir, "Mutualzz");
  run("lipo", [
    "-create",
    ...MAC_TARGETS.map((target) =>
      join(rustDir, "target", target, "release", "mutualzz")
    ),
    "-output",
    appBinary
  ]);
  cpSync(
    requireFile(join(appDir, "resources", "updater"), "updater"),
    updaterBinary
  );
  for (const binary of [appBinary, updaterBinary]) {
    chmodSync(binary, EXECUTABLE_MODE);
  }

  writeFileSync(join(contentsDir, "Info.plist"), macInfoPlist(version));
  writeFileSync(join(contentsDir, "PkgInfo"), "APPL????");
  cpSync(
    requireFile(join(appDir, "resources", "icons", "icon.icns"), "icon.icns"),
    join(resourcesDir, "icon.icns")
  );
  writeFileSync(join(resourcesDir, "app-version.txt"), version);
  writeFileSync(
    join(resourcesDir, "updater-runtime-version.txt"),
    updaterVersion
  );

  signMacCode(identity, appBinary);
  signMacCode(identity, updaterBinary);
  signMacCode(identity, appPath);
  run("codesign", ["--verify", "--deep", "--strict", "--verbose=2", appPath]);
  notarizeMacApp(appPath);

  const packagePath = join(
    releaseDir,
    `Mutualzz-rust-mac-universal-${version}.zip`
  );
  zipMacApp(appPath, packagePath);

  const setupPath = join(
    releaseDir,
    `Mutualzz-rust-mac-universal-${version}.dmg`
  );
  buildMacDmg(appPath, setupPath);
  return { packagePath, setupPath };
}

const ASSEMBLERS = {
  win: assembleWindows,
  linux: assembleLinux,
  mac: assembleMac
};

async function main() {
  const platform = process.argv[2];
  const assemble = Object.hasOwn(ASSEMBLERS, platform)
    ? ASSEMBLERS[platform]
    : null;
  if (!assemble) {
    console.error("Usage: node assemble-rust-release.mjs <win|linux|mac>");
    process.exit(1);
  }

  rmSync(releaseDir, { recursive: true, force: true });
  mkdirSync(stagingDir, { recursive: true });

  const version = readRustVersion();
  const updaterVersion = readUpdaterVersion();
  const artifacts = await assemble(version, updaterVersion);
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
