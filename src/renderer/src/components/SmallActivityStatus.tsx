import { observer } from "mobx-react-lite";
import type { PresencePayload } from "@mutualzz/types";
import { presenceStatusKeys } from "@mutualzz/i18n";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CustomStatusDisplay } from "@components/CustomStatus/CustomStatusDisplay";
import { useAppStore } from "@hooks/useStores";
import { useTranslation } from "react-i18next";
import { ActivityIcon } from "./Presence/ActivityIcon";
import {
  activityTypeLabelKey,
  findLyricsActivity,
  formatActivityPrimary,
  formatActivitySecondary
} from "@mutualzz/client";
import { getCustomActivity, getNonCustomActivities } from "@mutualzz/client";
import { useLyricLine } from "@renderer/hooks/useLyricLine";
import { MusicNotesIcon } from "@phosphor-icons/react";

interface Props {
  userId?: string;
  presence?: PresencePayload;
  vertical?: boolean;
  hideCustomStatus?: boolean;
  showStatus?: boolean;
  customOnly?: boolean;
}

export const SmallActivityStatus = observer(
  ({
    userId,
    presence,
    vertical,
    hideCustomStatus = false,
    showStatus = false,
    customOnly = false
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("common");
    const color = theme.typography.colors.accent;
    const profileRestricted =
      userId != null && app.profiles.isProfileRestricted(userId);
    const lyricLine = useLyricLine(
      profileRestricted ? null : findLyricsActivity(presence)
    );

    if (!presence) return null;

    if (lyricLine && !hideCustomStatus && !customOnly) {
      return (
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
          minWidth={0}
          width="100%"
        >
          <MusicNotesIcon
            size={14}
            weight="fill"
            color={color}
            css={{ flexShrink: 0 }}
          />
          <Typography
            level="label-xs"
            textColor={color}
            css={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              minWidth: 0,
              flex: 1
            }}
          >
            {lyricLine}
          </Typography>
        </Stack>
      );
    }

    const customActivity = getCustomActivity(presence);
    const otherActivities = profileRestricted
      ? []
      : getNonCustomActivities(presence);
    const activity = otherActivities[0] ?? null;

    const statusKey =
      presence.status === "online" ||
      presence.status === "idle" ||
      presence.status === "dnd"
        ? presenceStatusKeys[presence.status]
        : null;
    const status = statusKey ? t(statusKey) : null;

    if (customOnly) {
      if (!customActivity || hideCustomStatus) return null;
      return <CustomStatusDisplay activity={customActivity} fontSize={12} />;
    }

    if (customActivity && !hideCustomStatus) {
      const extraCount = profileRestricted ? 0 : otherActivities.length;
      return (
        <Stack
          direction={vertical ? "column" : "row"}
          alignItems="center"
          spacing={0.75}
          minWidth={0}
          width="100%"
        >
          <Stack minWidth={0}>
            <CustomStatusDisplay activity={customActivity} fontSize={12} />
          </Stack>
          {!vertical && extraCount > 0 && (
            <Typography
              level="label-xs"
              textColor="accent"
              css={{ lineHeight: 1, flexShrink: 0, opacity: 0.85 }}
            >
              +{extraCount}
            </Typography>
          )}
        </Stack>
      );
    }

    if (!activity && !customActivity && showStatus)
      return (
        <Typography fontSize={12} textColor="accent">
          {status}
        </Typography>
      );

    if (!activity && !customActivity) return null;

    const typeKey = activityTypeLabelKey(activity.type);
    const typeLabel = typeKey ? t(typeKey) : null;
    const title = formatActivityPrimary(activity);
    const secondary = formatActivitySecondary(activity);
    const line = typeLabel
      ? secondary
        ? `${typeLabel} ${title} · ${secondary}`
        : `${typeLabel} ${title}`
      : secondary
        ? `${title} · ${secondary}`
        : title;
    const extraCount = Math.max(0, otherActivities.length - 1);

    return (
      <Stack
        direction={vertical ? "column" : "row"}
        alignItems="center"
        spacing={0.75}
        minWidth={0}
        width="100%"
      >
        <ActivityIcon activity={activity} size={16} color={color} />
        <Typography
          level="label-xs"
          textColor={color}
          css={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            minWidth: 0,
            flex: 1
          }}
        >
          {line}
        </Typography>
        {extraCount > 0 && (
          <Typography
            level="label-xs"
            textColor={color}
            css={{ lineHeight: 1, flexShrink: 0, opacity: 0.85 }}
          >
            +{extraCount}
          </Typography>
        )}
      </Stack>
    );
  }
);
