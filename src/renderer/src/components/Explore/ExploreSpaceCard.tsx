import { Paper } from "@components/Paper";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceGameIcon } from "@components/Space/SpaceGameIcon";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceTraitPill } from "@components/Space/SpaceTraitPill";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import type {
  APIDiscoverableSpace,
  APISpaceMember,
  APISpaceTrait
} from "@mutualzz/types";
import { Button, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { findOfficialGameById } from "@renderer/presence/remoteGameCatalog";
import { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const ICON_SIZE = 56;
const BANNER_ASPECT_RATIO = 17 / 6;
const VISIBLE_TRAIT_LIMIT = 4;
const VISIBLE_GAME_LIMIT = 5;

interface Props {
  space: APIDiscoverableSpace;
  onSelectTrait: (trait: APISpaceTrait) => void;
  onSelectGame: (gameId: string) => void;
}

const CountDot = ({ color }: { color: string }) => (
  <span
    style={{
      width: 8,
      height: 8,
      borderRadius: 9999,
      backgroundColor: color,
      flexShrink: 0
    }}
  />
);

export const ExploreSpaceCard = observer(
  ({ space, onSelectTrait, onSelectGame }: Props) => {
    const app = useAppStore();
    const navigate = useNavigate();
    const { t } = useTranslation("space");
    const { theme } = useTheme();
    const isMember = !!app.spaces.get(space.id);
    const bannerUrl = Space.constructBannerUrl(space.id, space.banner, 512);
    const traits = space.traits ?? [];
    const gameIds = space.gameIds ?? [];
    const visibleTraits = traits.slice(0, VISIBLE_TRAIT_LIMIT);
    const visibleGameIds = gameIds.slice(0, VISIBLE_GAME_LIMIT);
    const hiddenGameCount = gameIds.length - visibleGameIds.length;

    const goToSpace = () =>
      navigate({ to: "/spaces/$spaceId", params: { spaceId: space.id } });

    const { mutate: join, isPending: isJoining } = useMutation({
      mutationKey: ["explore-join", space.id],
      mutationFn: () =>
        app.rest.put<APISpaceMember>(`/spaces/${space.id}/members`, {
          discovery: true
        }),
      onSuccess: goToSpace,
      onError: (exception) => toast.error(exception.message)
    });

    return (
      <Paper
        variant="outlined"
        direction="column"
        borderRadius={12}
        overflow="hidden"
        minWidth={0}
        css={{ backgroundColor: theme.colors.surface }}
      >
        <Stack
          flexShrink={0}
          css={{
            aspectRatio: String(BANNER_ASPECT_RATIO),
            backgroundColor: space.bannerColor ?? theme.colors.primary
          }}
        >
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt=""
              draggable={false}
              loading="lazy"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          )}
        </Stack>
        <Stack direction="column" spacing={1.5} px={2.5} pb={2.5} flex={1}>
          <Stack
            mt={-3.5}
            width={ICON_SIZE + 8}
            height={ICON_SIZE + 8}
            borderRadius={16}
            alignItems="center"
            justifyContent="center"
            css={{ backgroundColor: theme.colors.surface }}
          >
            <SpaceIcon space={space} size={ICON_SIZE} />
          </Stack>

          <Stack direction="column" spacing={0.5} minWidth={0}>
            <Stack direction="row" alignItems="center" spacing={0.75}>
              <Typography
                level="title-sm"
                fontWeight="bold"
                css={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
              >
                {space.name}
              </Typography>
              <SpaceBadge flags={space.flags} />
              {space.nsfw && (
                <Typography level="body-xs" fontWeight="bold" color="danger">
                  {t("explore.nsfw")}
                </Typography>
              )}
            </Stack>
            {space.description && (
              <Typography
                level="body-sm"
                textColor="muted"
                css={{
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                  overflowWrap: "anywhere"
                }}
              >
                {space.description}
              </Typography>
            )}
          </Stack>

          {visibleTraits.length > 0 && (
            <Stack direction="row" flexWrap="wrap" spacing={0.75}>
              {visibleTraits.map((trait) => (
                <button
                  key={trait.text}
                  type="button"
                  onClick={() => onSelectTrait(trait)}
                  css={{
                    all: "unset",
                    cursor: "pointer",
                    borderRadius: 9999,
                    "&:focus-visible": {
                      outline: `2px solid ${theme.colors.primary}`
                    }
                  }}
                >
                  <SpaceTraitPill trait={trait} />
                </button>
              ))}
            </Stack>
          )}

          {visibleGameIds.length > 0 && (
            <Stack direction="row" alignItems="center" spacing={0.75}>
              {visibleGameIds.map((gameId) => (
                <Tooltip
                  key={gameId}
                  content={findOfficialGameById(gameId)?.name ?? gameId}
                >
                  <button
                    type="button"
                    onClick={() => onSelectGame(gameId)}
                    css={{
                      all: "unset",
                      cursor: "pointer",
                      display: "flex",
                      borderRadius: 8,
                      "&:focus-visible": {
                        outline: `2px solid ${theme.colors.primary}`
                      }
                    }}
                  >
                    <SpaceGameIcon gameId={gameId} size={28} />
                  </button>
                </Tooltip>
              ))}
              {hiddenGameCount > 0 && (
                <Typography level="body-sm" textColor="muted">
                  +{hiddenGameCount}
                </Typography>
              )}
            </Stack>
          )}

          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1.5}
            mt="auto"
            pt={0.5}
          >
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Stack direction="row" alignItems="center" spacing={0.75}>
                <CountDot color={theme.colors.success} />
                <Typography level="body-xs" textColor="muted">
                  {t("explore.onlineCount", { count: space.onlineCount })}
                </Typography>
              </Stack>
              <Stack direction="row" alignItems="center" spacing={0.75}>
                <CountDot color={theme.colors.neutral} />
                <Typography level="body-xs" textColor="muted">
                  {t("roles.memberCount", { count: space.memberCount })}
                </Typography>
              </Stack>
            </Stack>
            <Button
              size="sm"
              variant={isMember ? "soft" : "solid"}
              color={isMember ? "neutral" : "success"}
              disabled={isJoining}
              onClick={isMember ? goToSpace : () => join()}
            >
              {isMember ? t("explore.goToSpace") : t("explore.join")}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    );
  }
);
