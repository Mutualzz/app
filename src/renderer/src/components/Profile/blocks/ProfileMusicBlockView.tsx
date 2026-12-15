import { Button } from "@components/Button";
import { AppleMusicAttribution } from "@components/Profile/shared/AppleMusicAttribution";
import {
  ProfileBlockBackgroundFill,
  profileBlockSurfaceCss
} from "@components/Profile/shared/ProfileBlockBackgroundFill";
import {
  profileMusicVolumeToGain,
  readProfileMusicVolumePercent,
  writeProfileMusicVolumePercent
} from "@components/Profile/shared/profileMusicPlayback.utils";
import { resolveFreshTrackPreviewUrl } from "@components/Profile/shared/profileMusicPlayer.utils";
import type { ProfileMusicBlock } from "@mutualzz/types";
import {
  dynamicElevation,
  resolveProfileBlockCornerRadius
} from "@mutualzz/ui-core";
import { Box, Slider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  ArrowSquareOutIcon,
  MusicNotesIcon,
  PauseIcon,
  PlayIcon
} from "@phosphor-icons/react";
import { Paper } from "@renderer/components/Paper";
import { useAppStore } from "@renderer/hooks/useStores";
import { useElementSize } from "@hooks/useElementSize";
import type { UserProfile } from "@stores/objects/UserProfile";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const MUSIC_BASE_WIDTH = 260;
const MUSIC_MIN_SCALE = 0.3;
const MUSIC_MAX_SCALE = 3;
const MUSIC_SCALE_STEP = 0.02;

function extractYoutubeVideoId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) return u.searchParams.get("v");
    if (u.hostname === "youtu.be")
      return u.pathname.slice(1).split("?")[0] || null;
  } catch {
    /* not a URL */
  }
  return null;
}

interface Props {
  block: ProfileMusicBlock;
  profile: UserProfile;
}

export const ProfileMusicBlockView = ({ block, profile }: Props) => {
  const { t } = useTranslation("common");
  const { t: tSettings } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const audioRef = useRef<HTMLAudioElement>(null);
  const seekingRef = useRef(false);
  const pendingSeekRef = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(readProfileMusicVolumePercent);
  const [youtubeActive, setYoutubeActive] = useState(false);
  const { ref: frameRef, size: frameSize } = useElementSize();
  const { ref: contentRef, size: contentSize } = useElementSize();
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!frameSize || !contentSize || contentSize.height <= 0) return;
    const fitScale = Math.min(
      MUSIC_MAX_SCALE,
      Math.max(
        MUSIC_MIN_SCALE,
        Math.min(
          frameSize.width / MUSIC_BASE_WIDTH,
          frameSize.height / contentSize.height
        )
      )
    );
    if (Math.abs(fitScale - scale) > MUSIC_SCALE_STEP) setScale(fitScale);
  }, [frameSize, contentSize, scale]);

  const audioHash = block.audioHash ?? null;
  const musicFallback = tSettings("profile.blocks.music");
  const title = audioHash
    ? (block.title ?? musicFallback)
    : (block.track?.name ?? block.title ?? block.trackUrl ?? musicFallback);
  const artists = audioHash
    ? (block.artists ?? null)
    : (block.track?.artists ?? block.artists ?? null);
  const image = audioHash
    ? (block.image ?? null)
    : (block.track?.image ?? block.image ?? null);
  const openUrl = block.track?.trackUrl ?? block.trackUrl ?? null;
  const source = audioHash ? null : (block.track?.source ?? null);

  const initialAudioSrc = audioHash
    ? profile.constructProfileMusicAudioUrl(audioHash)
    : (block.track?.previewUrl ?? block.previewUrl ?? null);
  const youtubeVideoId = block.youtubeUrl
    ? extractYoutubeVideoId(block.youtubeUrl)
    : null;
  const [audioSrc, setAudioSrc] = useState<string | null>(initialAudioSrc);

  const playbackMode: "audio" | "youtube" | null =
    audioSrc || block.track ? "audio" : youtubeVideoId ? "youtube" : null;

  const isFullSong = !!audioHash;
  const isPlaying = playbackMode === "youtube" ? youtubeActive : playing;

  const sourceBadge = isFullSong
    ? tSettings("profile.music.fullSong")
    : youtubeVideoId && !audioSrc && !block.track
      ? tSettings("profile.music.youtube")
      : audioSrc || block.track
        ? tSettings("profile.music.preview30s")
        : null;
  const cornerRadius = resolveProfileBlockCornerRadius(block, "desktop");

  useEffect(
    () => () => {
      audioRef.current?.pause();
    },
    []
  );

  useEffect(() => {
    seekingRef.current = false;
    setDuration(null);
    setCurrentTime(0);
    setPlaying(false);
    setYoutubeActive(false);
    setAudioSrc(initialAudioSrc);
  }, [initialAudioSrc, youtubeVideoId, block.track?.id, block.track?.source]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = profileMusicVolumeToGain(volume);
  }, [volume, audioSrc]);

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const total = Math.floor(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const toggle = async () => {
    if (playbackMode === "youtube") {
      setYoutubeActive((prev) => !prev);
      return;
    }
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }

    let nextSrc = audioSrc;
    if (!audioHash && block.track) {
      try {
        nextSrc = await resolveFreshTrackPreviewUrl(
          app,
          block.track.source,
          block.track.id
        );
        setAudioSrc(nextSrc);
      } catch {
        nextSrc = audioSrc;
      }
    }

    const audio = audioRef.current;
    if (!audio || !nextSrc) {
      if (youtubeVideoId) {
        setYoutubeActive(true);
        return;
      }
      toast.error(tSettings("profile.music.couldNotPlay"));
      return;
    }
    if (audio.getAttribute("src") !== nextSrc) {
      audio.src = nextSrc;
      audio.load();
    }
    audio.volume = profileMusicVolumeToGain(volume);
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
      if (youtubeVideoId) {
        setYoutubeActive(true);
        return;
      }
      toast.error(tSettings("profile.music.couldNotPlay"));
    }
  };

  return (
    <Paper
      width="100%"
      height="100%"
      flexDirection="column"
      borderRadius={cornerRadius}
      elevation={image ? 0 : app.settings?.preferEmbossed ? 5 : 1}
      css={{
        ...profileBlockSurfaceCss,
        overflow: "hidden",
        minWidth: 0,
        maxWidth: "100%"
      }}
    >
      <ProfileBlockBackgroundFill backgroundColor={block.backgroundColor} />
      {image && (
        <Box
          css={{
            position: "absolute",
            inset: 0,
            background: `url("${image}") center / cover no-repeat`,
            filter: "blur(18px) saturate(1.1)",
            opacity: 0.25,
            transform: "scale(1.08)",
            pointerEvents: "none"
          }}
        />
      )}
      <Box
        css={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.45) 100%)",
          pointerEvents: "none"
        }}
      />

      {playbackMode === "audio" && (
        <audio
          ref={audioRef}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onLoadedMetadata={() => {
            const audio = audioRef.current;
            if (!audio) return;
            setDuration(
              Number.isFinite(audio.duration) ? audio.duration : null
            );
          }}
          onSeeked={() => {
            seekingRef.current = false;
          }}
          onTimeUpdate={() => {
            if (seekingRef.current) return;
            const audio = audioRef.current;
            if (!audio) return;
            setCurrentTime(audio.currentTime || 0);
          }}
          css={{
            position: "absolute",
            width: 1,
            height: 1,
            opacity: 0,
            pointerEvents: "none"
          }}
        />
      )}

      {/* YouTube hidden iframe — mounted only while playing, unmounted to pause */}
      {playbackMode === "youtube" && youtubeActive && youtubeVideoId && (
        <Box
          aria-hidden
          css={{
            position: "absolute",
            width: 0,
            height: 0,
            overflow: "hidden",
            opacity: 0,
            pointerEvents: "none",
            left: 0,
            top: 0
          }}
        >
          <iframe
            title={tSettings("profile.music.youtubePlayer")}
            src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1`}
            allow="autoplay; encrypted-media"
            css={{
              width: 320,
              height: 180,
              border: 0
            }}
          />
        </Box>
      )}

      <Box
        ref={frameRef}
        css={{ position: "absolute", inset: 0, overflow: "hidden" }}
      >
        <div
          css={{
            width: frameSize ? frameSize.width / scale : "100%",
            height: frameSize ? frameSize.height / scale : "100%",
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: "top left",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center"
          }}
        >
          <div ref={contentRef}>
            <Stack
              direction="column"
              spacing={2.5}
              p={1.25}
              css={{
                position: "relative",
                minWidth: 0,
                maxWidth: "100%"
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.25}
                minWidth={0}
              >
                <Stack
                  width={52}
                  height={52}
                  borderRadius={12}
                  flexShrink={0}
                  css={{
                    overflow: "hidden",
                    background: image
                      ? `url("${image}") center / cover no-repeat`
                      : dynamicElevation(
                          theme.colors.surface,
                          app.settings?.preferEmbossed ? 5 : 1
                        ),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 10px 22px rgba(0,0,0,0.35)",
                    border: "1px solid rgba(255,255,255,0.14)"
                  }}
                >
                  {!image && (
                    <MusicNotesIcon size={22} color="rgba(255,255,255,0.85)" />
                  )}
                </Stack>

                <Stack direction="column" spacing={0.25} minWidth={0} flex={1}>
                  <Typography
                    level="body-sm"
                    fontWeight={700}
                    textColor="primary"
                    css={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      fontSize: "var(--pcf-sm)"
                    }}
                  >
                    {title}
                  </Typography>
                  {artists && (
                    <Typography
                      level="body-xs"
                      textColor="accent"
                      css={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        fontSize: "var(--pcf-xs)"
                      }}
                    >
                      {artists}
                    </Typography>
                  )}
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                    minWidth={0}
                    flexWrap="wrap"
                  >
                    {sourceBadge && (
                      <Typography
                        level="body-xs"
                        textColor="muted"
                        css={{ fontSize: "var(--pcf-xs)" }}
                      >
                        {sourceBadge}
                      </Typography>
                    )}
                    {source === "itunes" && (
                      <Typography
                        level="body-xs"
                        textColor="muted"
                        css={{ fontSize: "var(--pcf-xs)" }}
                      >
                        {tSettings("profile.music.courtesyOfItunes")}
                      </Typography>
                    )}
                  </Stack>
                </Stack>
              </Stack>

              {/* Scrubber — audio modes only (no scrubber for YouTube) */}
              {playbackMode === "audio" && (
                <Stack
                  direction="column"
                  spacing={0.5}
                  minWidth={0}
                  width="100%"
                >
                  <Box
                    css={{
                      width: "100%",
                      minWidth: 0,
                      boxSizing: "border-box",
                      px: 1.25,
                      overflow: "hidden"
                    }}
                  >
                    <Slider
                      min={0}
                      max={Math.max(0, duration ?? (isFullSong ? 0 : 30))}
                      step={0.25}
                      value={Math.min(currentTime, duration ?? currentTime)}
                      onChange={(_, value) => {
                        seekingRef.current = true;
                        pendingSeekRef.current = value as number;
                        setCurrentTime(value as number);
                      }}
                      onChangeCommitted={() => {
                        const seek = pendingSeekRef.current;
                        pendingSeekRef.current = null;
                        if (seek !== null && audioRef.current)
                          audioRef.current.currentTime = seek;
                      }}
                      css={{ width: "100%" }}
                    />
                  </Box>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography
                      level="body-xs"
                      css={{
                        color: "rgba(255,255,255,0.65)",
                        fontSize: "var(--pcf-xs)"
                      }}
                    >
                      {formatTime(currentTime)}
                    </Typography>
                    <Typography
                      level="body-xs"
                      css={{
                        color: "rgba(255,255,255,0.65)",
                        fontSize: "var(--pcf-xs)"
                      }}
                    >
                      {duration != null
                        ? formatTime(duration)
                        : isFullSong
                          ? "—:——"
                          : "0:30"}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="column"
                    spacing={0.35}
                    p={1}
                    css={{
                      borderRadius: 10,
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)"
                    }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                    >
                      <Typography
                        level="body-xs"
                        css={{
                          color: "rgba(255,255,255,0.65)",
                          fontSize: "var(--pcf-xs)"
                        }}
                      >
                        {t("media.volume")}
                      </Typography>
                      <Typography
                        level="body-xs"
                        css={{
                          color: "rgba(255,255,255,0.65)",
                          fontSize: "var(--pcf-xs)"
                        }}
                      >
                        {volume}%
                      </Typography>
                    </Stack>
                    <Box
                      css={{
                        width: "100%",
                        minWidth: 0,
                        boxSizing: "border-box",
                        px: 1.25,
                        overflow: "hidden"
                      }}
                    >
                      <Slider
                        min={0}
                        max={100}
                        value={volume}
                        onChange={(_, value) => {
                          const next = writeProfileMusicVolumePercent(
                            value as number
                          );
                          setVolume(next);
                        }}
                        css={{ width: "100%" }}
                      />
                    </Box>
                  </Stack>
                </Stack>
              )}

              <Stack
                direction="row"
                spacing={0.75}
                flexWrap="wrap"
                alignItems="center"
              >
                {playbackMode && (
                  <Button
                    size="sm"
                    color="primary"
                    onClick={toggle}
                    startDecorator={isPlaying ? <PauseIcon /> : <PlayIcon />}
                  >
                    {isPlaying ? t("media.pause") : t("media.play")}
                  </Button>
                )}
                {source === "itunes" ? (
                  <Box css={{ marginLeft: "auto" }}>
                    <AppleMusicAttribution
                      trackUrl={openUrl}
                      showText={false}
                    />
                  </Box>
                ) : (
                  openUrl && (
                    <Button
                      size="sm"
                      color="neutral"
                      variant="plain"
                      onClick={() =>
                        window.open(openUrl, "_blank", "noreferrer")
                      }
                      startDecorator={<ArrowSquareOutIcon />}
                    >
                      {t("open")}
                    </Button>
                  )
                )}
              </Stack>
            </Stack>
          </div>
        </div>
      </Box>
    </Paper>
  );
};
