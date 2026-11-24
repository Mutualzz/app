import appleMusicBadgeUrl from "@assets/brands/apple-music-badge.svg?url";
import { Stack, Typography } from "@mutualzz/ui-web";
import { openExternalLink } from "@utils/index";
import { useTranslation } from "react-i18next";

const MIN_BADGE_HEIGHT = 30;
const CLEAR_SPACE_RATIO = 0.1;
const APPLE_MUSIC_URL = "https://music.apple.com";

interface Props {
  trackUrl?: string | null;
  badgeHeight?: number;
  showBadge?: boolean;
  showText?: boolean;
}

export const AppleMusicAttribution = ({
  trackUrl,
  badgeHeight = MIN_BADGE_HEIGHT,
  showBadge = true,
  showText = true
}: Props) => {
  const { t } = useTranslation("settings");
  const height = Math.max(badgeHeight, MIN_BADGE_HEIGHT);
  const href = trackUrl || APPLE_MUSIC_URL;
  const badgeLabel = t("profile.music.listenOnAppleMusic");

  return (
    <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
      {showBadge && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={badgeLabel}
          onClick={(event) => {
            event.preventDefault();
            void openExternalLink(href);
          }}
          css={{
            display: "inline-flex",
            flexShrink: 0,
            padding: height * CLEAR_SPACE_RATIO
          }}
        >
          <img
            src={appleMusicBadgeUrl}
            alt={badgeLabel}
            draggable={false}
            css={{ display: "block", height, width: "auto" }}
          />
        </a>
      )}
      {showText && (
        <Typography level="body-xs" textColor="muted">
          {t("profile.music.courtesyOfItunes")}
        </Typography>
      )}
    </Stack>
  );
};
