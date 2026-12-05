import type { APIChangelog, ChangelogPlatform } from "@mutualzz/types";

export const CHANGELOG_PLATFORM: ChangelogPlatform = "desktop";

export const ALL_CHANGELOG_PLATFORMS: ChangelogPlatform[] = [
  "desktop",
  "desktopRust",
  "mobile"
];

export const changelogVersionFor = (
  changelog: APIChangelog,
  platform: ChangelogPlatform
) =>
  ({
    desktop: changelog.desktopVersion,
    desktopRust: changelog.desktopRustVersion,
    mobile: changelog.mobileVersion
  })[platform] ?? null;
