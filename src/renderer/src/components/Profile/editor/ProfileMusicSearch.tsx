import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { AppleMusicAttribution } from "@components/Profile/shared/AppleMusicAttribution";
import { useAppStore } from "@hooks/useStores";
import type {
  APIProfileMusicArtistTracks,
  APIProfileMusicSearchArtist,
  APIProfileMusicSearchResult,
  APIProfileMusicSearchTrack
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Input, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  CaretLeftIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  MicrophoneStageIcon,
  MusicNotesIcon,
  XIcon
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const SEARCH_DEBOUNCE_MS = 350;
const MIN_SEARCH_LENGTH = 2;
const SEARCH_LIMIT = 20;

export const TrackArtwork = ({
  image,
  size = 48
}: {
  image?: string | null;
  size?: number;
}) => {
  const { theme } = useTheme();
  const neutralSoftBg = formatColor(theme.colors.neutral, {
    alpha: 10,
    format: "hexa"
  });

  return image ? (
    <img
      src={image}
      alt=""
      width={size}
      height={size}
      css={{
        borderRadius: 8,
        objectFit: "cover",
        flexShrink: 0,
        display: "block"
      }}
    />
  ) : (
    <Stack
      width={size}
      height={size}
      alignItems="center"
      justifyContent="center"
      css={{ borderRadius: 8, background: neutralSoftBg, flexShrink: 0 }}
    >
      <MusicNotesIcon size={size <= 40 ? 16 : 20} />
    </Stack>
  );
};

const ellipsis = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap"
} as const;

const SectionLabel = ({ children }: { children: ReactNode }) => (
  <Typography
    level="body-xs"
    fontWeight={700}
    textColor="muted"
    px={0.5}
    pt={0.5}
    css={{ letterSpacing: "0.04em", textTransform: "uppercase" }}
  >
    {children}
  </Typography>
);

const ResultRow = ({
  onClick,
  children
}: {
  onClick: () => void;
  children: ReactNode;
}) => {
  const { theme } = useTheme();
  const hoverBg = formatColor(theme.colors.neutral, {
    alpha: 10,
    format: "hexa"
  });

  return (
    <Stack
      role="button"
      tabIndex={0}
      direction="row"
      alignItems="center"
      spacing={0.75}
      p={0.75}
      width="100%"
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      css={{
        cursor: "pointer",
        borderRadius: 8,
        transition: "background 0.15s ease",
        "&:hover, &:focus-visible": { background: hoverBg }
      }}
    >
      {children}
    </Stack>
  );
};

const TrackRow = ({
  track,
  onSelect
}: {
  track: APIProfileMusicSearchTrack;
  onSelect: (track: APIProfileMusicSearchTrack) => void;
}) => (
  <ResultRow onClick={() => onSelect(track)}>
    <TrackArtwork image={track.image} size={40} />
    <Stack direction="column" spacing={0.25} minWidth={0} flex={1}>
      <Typography level="body-sm" fontWeight={600} css={ellipsis}>
        {track.name}
      </Typography>
      <Typography level="body-xs" css={{ ...ellipsis, opacity: 0.7 }}>
        {track.artists}
      </Typography>
      {track.album && (
        <Typography level="body-xs" css={{ ...ellipsis, opacity: 0.5 }}>
          {track.album}
        </Typography>
      )}
    </Stack>
  </ResultRow>
);

const ArtistRow = ({
  artist,
  onOpen
}: {
  artist: APIProfileMusicSearchArtist;
  onOpen: (artist: APIProfileMusicSearchArtist) => void;
}) => {
  const { theme } = useTheme();
  const neutralSoftBg = formatColor(theme.colors.neutral, {
    alpha: 10,
    format: "hexa"
  });

  return (
    <ResultRow onClick={() => onOpen(artist)}>
      <Stack
        width={40}
        height={40}
        alignItems="center"
        justifyContent="center"
        flexShrink={0}
        css={{ borderRadius: "50%", background: neutralSoftBg }}
      >
        <MicrophoneStageIcon size={18} />
      </Stack>
      <Stack direction="column" spacing={0.25} minWidth={0} flex={1}>
        <Typography level="body-sm" fontWeight={600} css={ellipsis}>
          {artist.name}
        </Typography>
        {artist.genre && (
          <Typography level="body-xs" css={{ ...ellipsis, opacity: 0.6 }}>
            {artist.genre}
          </Typography>
        )}
      </Stack>
      <CaretRightIcon size={14} css={{ opacity: 0.5, flexShrink: 0 }} />
    </ResultRow>
  );
};

interface Props {
  onSelect: (track: APIProfileMusicSearchTrack) => void;
}

export const ProfileMusicSearch = observer(({ onSelect }: Props) => {
  const { t: tSettings } = useTranslation("settings");
  const { theme } = useTheme();
  const app = useAppStore();
  const outlinedBorder = formatColor(theme.colors.neutral, {
    alpha: 30,
    format: "hexa"
  });
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [openArtist, setOpenArtist] =
    useState<APIProfileMusicSearchArtist | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_SEARCH_LENGTH) {
      setDebouncedQuery("");
      return;
    }
    const timer = window.setTimeout(
      () => setDebouncedQuery(trimmed),
      SEARCH_DEBOUNCE_MS
    );
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setOpenArtist(null);
  }, [debouncedQuery]);

  const trimmedQuery = query.trim();
  const isDebouncing =
    trimmedQuery.length >= MIN_SEARCH_LENGTH && trimmedQuery !== debouncedQuery;

  const searchQuery = useQuery({
    queryKey: ["profile-music-search", debouncedQuery],
    enabled: debouncedQuery.length >= MIN_SEARCH_LENGTH,
    staleTime: 5 * 60_000,
    queryFn: () =>
      app.rest.get<APIProfileMusicSearchResult>("/@me/profile/music/search", {
        q: debouncedQuery,
        limit: SEARCH_LIMIT
      })
  });

  const artistQuery = useQuery({
    queryKey: ["profile-music-artist-tracks", openArtist?.id],
    enabled: !!openArtist,
    staleTime: 5 * 60_000,
    queryFn: () =>
      app.rest.get<APIProfileMusicArtistTracks>(
        `/@me/profile/music/artists/${openArtist?.id}/tracks`
      )
  });

  const resetSearch = () => {
    setQuery("");
    setDebouncedQuery("");
    setOpenArtist(null);
  };

  const selectTrack = (track: APIProfileMusicSearchTrack) => {
    if (!track.previewUrl) return;
    onSelect(track);
    resetSearch();
  };

  const showResults = debouncedQuery.length >= MIN_SEARCH_LENGTH;
  const loading = openArtist
    ? artistQuery.isFetching
    : isDebouncing || searchQuery.isFetching;
  const tracks = openArtist
    ? (artistQuery.data?.tracks ?? [])
    : (searchQuery.data?.tracks ?? []);
  const artists = openArtist ? [] : (searchQuery.data?.artists ?? []);
  const hasResults = tracks.length > 0 || artists.length > 0;

  return (
    <Stack direction="column" spacing={1} width="100%">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={tSettings("profile.music.searchSongs")}
        startDecorator={<MagnifyingGlassIcon />}
        endDecorator={
          query ? (
            <XIcon css={{ cursor: "pointer" }} onClick={resetSearch} />
          ) : undefined
        }
      />
      {trimmedQuery.length > 0 && trimmedQuery.length < MIN_SEARCH_LENGTH && (
        <Typography level="body-xs" css={{ opacity: 0.55 }}>
          {tSettings("profile.music.typeAtLeast", { min: MIN_SEARCH_LENGTH })}
        </Typography>
      )}
      {showResults && (
        <Paper
          variant="plain"
          borderRadius={10}
          p={0.75}
          direction="column"
          spacing={0.25}
          width="100%"
          css={{
            maxHeight: 360,
            overflow: "auto",
            border: `1px solid ${outlinedBorder}`
          }}
        >
          {openArtist && (
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Tooltip content={tSettings("profile.music.backToResults")}>
                <IconButton
                  size="sm"
                  variant="plain"
                  aria-label={tSettings("profile.music.backToResults")}
                  onClick={() => setOpenArtist(null)}
                >
                  <CaretLeftIcon />
                </IconButton>
              </Tooltip>
              <Typography
                level="body-sm"
                fontWeight={700}
                css={{ ...ellipsis, minWidth: 0 }}
              >
                {tSettings("profile.music.songsBy", {
                  artist: openArtist.name
                })}
              </Typography>
            </Stack>
          )}
          {loading && (
            <Typography level="body-xs" p={0.5} css={{ opacity: 0.65 }}>
              {isDebouncing && !openArtist
                ? tSettings("profile.music.waitingToType")
                : tSettings("profile.music.searching")}
            </Typography>
          )}
          {!loading && artists.length > 0 && (
            <>
              <SectionLabel>{tSettings("profile.music.artists")}</SectionLabel>
              {artists.map((artist) => (
                <ArtistRow
                  key={artist.id}
                  artist={artist}
                  onOpen={setOpenArtist}
                />
              ))}
            </>
          )}
          {!loading && tracks.length > 0 && (
            <>
              {!openArtist && (
                <SectionLabel>{tSettings("profile.music.songs")}</SectionLabel>
              )}
              {tracks.map((track) => (
                <TrackRow key={track.id} track={track} onSelect={selectTrack} />
              ))}
            </>
          )}
          {!loading && !hasResults && (
            <Typography level="body-xs" p={0.5} css={{ opacity: 0.65 }}>
              {tSettings("profile.music.noTracksFound")}
            </Typography>
          )}
          {!loading && hasResults && (
            <AppleMusicAttribution showBadge={false} />
          )}
        </Paper>
      )}
    </Stack>
  );
});
