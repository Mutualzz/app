import { Paper } from "@components/Paper";
import { SpaceGameIcon } from "@components/Space/SpaceGameIcon";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceTraitPill } from "@components/Space/SpaceTraitPill";
import { Tooltip } from "@components/Tooltip";
import type {
  APISpaceLink,
  APISpacePartial,
  APISpaceTrait
} from "@mutualzz/types";
import { SpaceLinkButtons } from "@components/Space/SpaceLinkButtons";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { findOfficialGameById } from "@renderer/presence/remoteGameCatalog";
import type { Space } from "@stores/objects/Space";
import {
  DEFAULT_BANNER_ASPECT_RATIO,
  bannerAspectRatioOf
} from "@components/Space/SpaceBanner";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const VISIBLE_GAME_LIMIT = 6;
const ICON_SIZE = 64;
const COLOR_BANNER_ASPECT_RATIO = 17 / 6;

interface Props {
  space: Space | APISpacePartial;
  name: string;
  bannerUrl: string | null;
  bannerColor: string | null;
  traits: APISpaceTrait[];
  gameIds: string[];
  links: APISpaceLink[];
  width?: number | string;
}

export const SpaceProfilePreview = observer(
  ({
    space,
    name,
    bannerUrl,
    bannerColor,
    traits,
    gameIds,
    links,
    width = 340
  }: Props) => {
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const visibleGameIds = gameIds.slice(0, VISIBLE_GAME_LIMIT);
    const hiddenGameCount = gameIds.length - visibleGameIds.length;
    const [loadedBanner, setLoadedBanner] = useState<{
      url: string;
      aspectRatio: number;
    } | null>(null);
    const bannerAspectRatio = !bannerUrl
      ? COLOR_BANNER_ASPECT_RATIO
      : loadedBanner?.url === bannerUrl
        ? loadedBanner.aspectRatio
        : DEFAULT_BANNER_ASPECT_RATIO;

    return (
      <Paper
        variant="outlined"
        direction="column"
        borderRadius={12}
        overflow="hidden"
        width={width}
        css={{ backgroundColor: theme.colors.surface }}
      >
        <Stack
          flexShrink={0}
          css={{
            aspectRatio: String(bannerAspectRatio),
            backgroundColor: bannerColor ?? theme.colors.primary
          }}
        >
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt=""
              draggable={false}
              onLoad={(event) => {
                const aspectRatio = bannerAspectRatioOf(event.currentTarget);
                if (aspectRatio)
                  setLoadedBanner({ url: bannerUrl, aspectRatio });
              }}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )}
        </Stack>
        <Stack direction="column" spacing={1.5} px={3} pb={3}>
          <Stack
            mt={-4}
            width={ICON_SIZE + 8}
            height={ICON_SIZE + 8}
            borderRadius={16}
            alignItems="center"
            justifyContent="center"
            css={{ backgroundColor: theme.colors.surface }}
          >
            <SpaceIcon space={space} size={ICON_SIZE} />
          </Stack>
          <Typography level="title-md" fontWeight="bold">
            {name || space.name}
          </Typography>
          {traits.length > 0 && (
            <Stack direction="row" flexWrap="wrap" spacing={0.75}>
              {traits.map((trait) => (
                <SpaceTraitPill key={trait.text} trait={trait} />
              ))}
            </Stack>
          )}
          {gameIds.length > 0 && (
            <Stack direction="column" spacing={0.75}>
              <Typography
                level="body-xs"
                fontWeight="bold"
                textColor="muted"
                textTransform="uppercase"
              >
                {t("profile.games")}
              </Typography>
              <Stack direction="row" alignItems="center" spacing={0.75}>
                {visibleGameIds.map((gameId) => (
                  <Tooltip
                    key={gameId}
                    content={findOfficialGameById(gameId)?.name ?? gameId}
                  >
                    <span>
                      <SpaceGameIcon gameId={gameId} size={32} />
                    </span>
                  </Tooltip>
                ))}
                {hiddenGameCount > 0 && (
                  <Typography level="body-sm" textColor="muted">
                    +{hiddenGameCount}
                  </Typography>
                )}
              </Stack>
            </Stack>
          )}
          <SpaceLinkButtons links={links} />
        </Stack>
      </Paper>
    );
  }
);
