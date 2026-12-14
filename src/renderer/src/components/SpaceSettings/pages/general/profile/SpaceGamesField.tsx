import { IconButton } from "@components/IconButton";
import { SpaceGameIcon } from "@components/Space/SpaceGameIcon";
import { Tooltip } from "@components/Tooltip";
import { formatColor } from "@mutualzz/ui-core";
import {
  Button,
  Input,
  Popover,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { SPACE_GAME_LIMIT } from "@mutualzz/validators";
import { MagnifyingGlassIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import {
  findOfficialGameById,
  getOfficialGameCatalog
} from "@renderer/presence/remoteGameCatalog";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SpaceProfileField } from "./SpaceProfileField";

const SEARCH_RESULT_LIMIT = 8;
const TILE_HEIGHT = 56;

interface Props {
  gameIds: string[];
  onChange: (gameIds: string[]) => void;
  disabled?: boolean;
}

export const SpaceGamesField = ({ gameIds, onChange, disabled }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const [query, setQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const isFull = gameIds.length >= SPACE_GAME_LIMIT;
  const trimmedQuery = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!trimmedQuery) return [];
    const selected = new Set(gameIds);
    return getOfficialGameCatalog()
      .filter(
        (game) =>
          !selected.has(game.id) &&
          game.name.toLowerCase().includes(trimmedQuery)
      )
      .sort(
        (first, second) =>
          Number(!first.name.toLowerCase().startsWith(trimmedQuery)) -
            Number(!second.name.toLowerCase().startsWith(trimmedQuery)) ||
          first.name.localeCompare(second.name)
      )
      .slice(0, SEARCH_RESULT_LIMIT);
  }, [trimmedQuery, gameIds]);

  const tileColor = formatColor(theme.colors.neutral, {
    alpha: 6,
    format: "hexa"
  });
  const hoverColor = formatColor(theme.colors.neutral, {
    alpha: 10,
    format: "hexa"
  });

  const addGame = (gameId: string) => {
    onChange([...gameIds, gameId]);
    setQuery("");
    setIsSearchOpen(false);
  };

  return (
    <SpaceProfileField
      label={t("profile.games")}
      description={t("profile.gamesHint")}
      count={{ value: gameIds.length, max: SPACE_GAME_LIMIT }}
    >
      {gameIds.length > 0 && (
        <Stack
          css={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
            gap: theme.spacing(1.5)
          }}
        >
          {gameIds.map((gameId) => {
            const name = findOfficialGameById(gameId)?.name ?? gameId;
            return (
              <Stack
                key={gameId}
                direction="row"
                alignItems="center"
                spacing={1.5}
                height={TILE_HEIGHT}
                pl={1.5}
                pr={1}
                borderRadius={10}
                css={{
                  backgroundColor: tileColor,
                  "& .remove-game": { opacity: 0, transition: "opacity 120ms" },
                  "&:hover .remove-game, &:focus-within .remove-game": {
                    opacity: 1
                  }
                }}
              >
                <SpaceGameIcon gameId={gameId} size={36} />
                <Typography
                  level="body-sm"
                  fontWeight={600}
                  css={{
                    flex: 1,
                    minWidth: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                >
                  {name}
                </Typography>
                <Tooltip content={t("profile.removeGame", { name })}>
                  <IconButton
                    className="remove-game"
                    size="sm"
                    variant="plain"
                    color="neutral"
                    aria-label={t("profile.removeGame", { name })}
                    onClick={() =>
                      onChange(gameIds.filter((id) => id !== gameId))
                    }
                    disabled={disabled}
                    css={{ borderRadius: 9999 }}
                  >
                    <XIcon size={12} weight="bold" />
                  </IconButton>
                </Tooltip>
              </Stack>
            );
          })}
        </Stack>
      )}
      {!isFull && (
        <Stack direction="row">
          <Popover
            isOpen={isSearchOpen}
            onOpenChange={(open) => {
              if (open && disabled) return;
              setIsSearchOpen(open);
              if (!open) setQuery("");
            }}
            placement="bottom"
            align="start"
            trigger={
              <Button
                size="sm"
                variant="soft"
                color="neutral"
                startDecorator={<PlusIcon weight="bold" />}
                disabled={disabled}
              >
                {t("profile.addGame")}
              </Button>
            }
          >
            <Stack direction="column" spacing={1} p={1.5} width={300}>
              <Input
                autoFocus
                size="sm"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("profile.gameSearchPlaceholder")}
                startDecorator={<MagnifyingGlassIcon />}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && results[0])
                    addGame(results[0].id);
                }}
                fullWidth
              />
              {trimmedQuery && results.length === 0 && (
                <Typography level="body-sm" textColor="muted" px={1} py={1}>
                  {t("profile.noGamesFound")}
                </Typography>
              )}
              {results.map((game) => (
                <Stack
                  key={game.id}
                  role="button"
                  tabIndex={0}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                  px={1}
                  py={0.75}
                  borderRadius={6}
                  onClick={() => addGame(game.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") addGame(game.id);
                  }}
                  css={{
                    cursor: "pointer",
                    "&:hover, &:focus-visible": { backgroundColor: hoverColor }
                  }}
                >
                  <SpaceGameIcon gameId={game.id} size={28} />
                  <Typography level="body-sm">{game.name}</Typography>
                </Stack>
              ))}
            </Stack>
          </Popover>
        </Stack>
      )}
    </SpaceProfileField>
  );
};
