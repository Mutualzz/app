import { mixTransparent, themeColorVar } from "@mutualzz/ui-core";
import type { APIChangelog, ChangelogPlatform } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";
import { CHANGELOG_PLATFORM, changelogVersionFor } from "./changelogPlatform";

interface ChangelogVersionPillsProps {
  changelog: APIChangelog;
  platforms?: ChangelogPlatform[];
  blurred?: boolean;
}

export const ChangelogVersionPills = ({
  changelog,
  platforms = [CHANGELOG_PLATFORM],
  blurred = false
}: ChangelogVersionPillsProps) => {
  const { t } = useTranslation("common");
  const showPlatformName = platforms.length > 1;

  return platforms.map((platform) => {
    const version = changelogVersionFor(changelog, platform);
    if (!version) return null;

    return (
      <span
        key={platform}
        css={{
          display: "inline-flex",
          flexShrink: 0,
          padding: "2px 8px",
          borderRadius: 999,
          backgroundColor: mixTransparent(themeColorVar("neutral"), 12),
          backdropFilter: blurred ? "blur(8px)" : undefined
        }}
      >
        <Typography
          level="body-xs"
          textColor="muted"
          fontWeight={600}
          whiteSpace="nowrap"
        >
          {showPlatformName
            ? t(`changelog.platforms.${platform}`, { version })
            : `v${version}`}
        </Typography>
      </span>
    );
  });
};
