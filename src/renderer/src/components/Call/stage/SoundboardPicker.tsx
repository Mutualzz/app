import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { useSoundPreview } from "@components/Settings/expressions/useSoundPreview";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import {
  type APIExpression,
  ExpressionType,
  type HttpException
} from "@mutualzz/types";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import {
  Input,
  Popover,
  Slider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  CaretDownIcon,
  CaretRightIcon,
  ClockIcon,
  LockSimpleIcon,
  MagnifyingGlassIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  StarIcon,
  StopIcon,
  TrendUpIcon,
  SmileyIcon
} from "@phosphor-icons/react";
import type { Expression } from "@stores/objects/Expression";
import { useMutation, useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const RAIL_ICON_SIZE = 32;
const SHORTLIST_SIZE = 6;

interface SoundSection {
  id: string;
  title: string;
  icon: ReactNode;
  headerIcon: ReactNode;
  sounds: Expression[];
  locked: boolean;
}

const byName = (first: Expression, second: Expression) =>
  first.name.localeCompare(second.name);

interface SoundTileProps {
  sound: Expression;
  locked: boolean;
  disabled: boolean;
  previewing: boolean;
  favorite: boolean;
  onPlay: () => void;
  onPreview: () => void;
  onToggleFavorite: () => void;
}

const SoundTile = observer(
  ({
    sound,
    locked,
    disabled,
    previewing,
    favorite,
    onPlay,
    onPreview,
    onToggleFavorite
  }: SoundTileProps) => {
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const hasEmoji = Boolean(sound.emojiId || sound.emojiName);
    const background = mixTransparent(typographyColorVar("primary"), 6);
    const hoverBackground = mixTransparent(typographyColorVar("primary"), 12);

    return (
      <div
        css={{
          position: "relative",
          minWidth: 0,
          "&:hover .soundboard-hover, &:focus-within .soundboard-hover": {
            opacity: 1
          }
        }}
      >
        <button
          type="button"
          disabled={disabled || locked}
          aria-label={t("voice.soundboard.play", { name: sound.name })}
          onClick={onPlay}
          css={{
            all: "unset",
            boxSizing: "border-box",
            width: "100%",
            height: "2.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: theme.spacing(1),
            paddingInline: theme.spacing(4),
            borderRadius: 8,
            backgroundColor: background,
            cursor: disabled || locked ? "not-allowed" : "pointer",
            transition: "background-color 0.2s ease",
            "&:hover:not(:disabled)": { backgroundColor: hoverBackground },
            "&:focus-visible": {
              outline: `2px solid ${theme.colors.primary}`,
              outlineOffset: -2
            }
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            minWidth={0}
            css={{ opacity: locked || disabled ? 0.4 : 1 }}
          >
            {hasEmoji && (
              <ForumTagEmoji
                emojiId={sound.emojiId}
                emojiName={sound.emojiName}
                size={18}
              />
            )}
            <Typography
              level="body-sm"
              fontWeight={600}
              css={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap"
              }}
            >
              {sound.name}
            </Typography>
          </Stack>
          {locked && (
            <LockSimpleIcon
              weight="fill"
              size={16}
              css={{ position: "absolute" }}
            />
          )}
        </button>
        {!locked && (
          <div
            className="soundboard-hover"
            css={{
              position: "absolute",
              left: theme.spacing(0.5),
              top: "50%",
              transform: "translateY(-50%)",
              opacity: previewing ? 1 : 0,
              transition: "opacity 0.2s ease"
            }}
          >
            <Tooltip content={t("voice.soundboard.preview")} placement="top">
              <IconButton
                size="sm"
                aria-label={t("voice.soundboard.preview")}
                color={previewing ? "primary" : undefined}
                onClick={onPreview}
              >
                {previewing ? (
                  <StopIcon weight="fill" />
                ) : (
                  <SpeakerHighIcon weight="fill" />
                )}
              </IconButton>
            </Tooltip>
          </div>
        )}
        <div
          className="soundboard-hover"
          css={{
            position: "absolute",
            right: theme.spacing(0.5),
            top: "50%",
            transform: "translateY(-50%)",
            opacity: 0,
            transition: "opacity 0.2s ease"
          }}
        >
          <Tooltip
            content={
              favorite
                ? t("voice.soundboard.unfavorite")
                : t("voice.soundboard.favorite")
            }
            placement="top"
          >
            <IconButton
              size="sm"
              aria-label={
                favorite
                  ? t("voice.soundboard.unfavorite")
                  : t("voice.soundboard.favorite")
              }
              aria-pressed={favorite}
              color={favorite ? "warning" : undefined}
              onClick={onToggleFavorite}
            >
              <StarIcon weight={favorite ? "fill" : "regular"} />
            </IconButton>
          </Tooltip>
        </div>
      </div>
    );
  }
);

const SoundboardVolumeButton = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const label = t("voice.soundboard.volume");

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={containerRef} css={{ position: "relative", flexShrink: 0 }}>
      <Tooltip content={label}>
        <IconButton
          variant="plain"
          color={open ? "primary" : "neutral"}
          aria-label={label}
          aria-expanded={open}
          onClick={() => setOpen((shown) => !shown)}
        >
          {app.voice.soundboardVolume <= 0 ? (
            <SpeakerSlashIcon weight="fill" />
          ) : (
            <SpeakerHighIcon weight="fill" />
          )}
        </IconButton>
      </Tooltip>
      {open && (
        <Paper
          elevation={app.settings?.preferEmbossed ? 5 : 2}
          borderRadius={8}
          direction="column"
          spacing={1.5}
          px={2}
          py={1.5}
          css={{
            position: "absolute",
            top: `calc(100% + ${theme.spacing(1)})`,
            right: 0,
            zIndex: 10,
            width: "16rem"
          }}
        >
          <Typography level="body-sm" fontWeight={600}>
            {label}
          </Typography>
          <Slider
            min={0}
            max={100}
            value={app.voice.soundboardVolume}
            aria-label={label}
            onChange={(_, value) => {
              if (typeof value === "number")
                app.voice.setSoundboardVolume(value);
            }}
          />
        </Paper>
      )}
    </div>
  );
});

const SoundboardContent = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const sectionRefs = useRef(new Map<string, HTMLDivElement>());
  const preview = useSoundPreview();
  const { voice } = app;
  const account = app.account;
  const channel = voice.channel;
  const currentSpaceId = voice.currentSpaceId
    ? String(voice.currentSpaceId)
    : null;
  const currentSpace = currentSpaceId ? app.spaces.get(currentSpaceId) : null;
  const me = currentSpace?.members.me;

  const { isLoading } = useQuery({
    queryKey: ["soundboard-sounds", "@me"],
    queryFn: async () => {
      const sounds = await app.rest.get<APIExpression[]>("/soundboard/sounds");
      app.expressions.addAll(sounds);
      return sounds;
    }
  });

  const { data: topSoundIds = [] } = useQuery({
    queryKey: ["soundboard-top", currentSpaceId],
    enabled: !!currentSpaceId,
    queryFn: () =>
      app.rest.get<string[]>("/soundboard/top", { spaceId: currentSpaceId! })
  });

  const { mutate: playSound, isPending } = useMutation({
    mutationKey: ["play-soundboard-sound", channel?.id],
    mutationFn: (soundId: string) =>
      app.rest.post(`/channels/${channel!.id}/send-soundboard-sound`, {
        soundId
      }),
    onSuccess: (_, soundId) => voice.recordSoundboardPlay(soundId),
    onError: (error: HttpException) =>
      toast.error(error.message || t("voice.soundboard.playFailed"))
  });

  const canUseSoundboard = currentSpace
    ? (me?.hasPermission("UseSoundboard", channel) ?? false)
    : true;
  const canUseExternal = currentSpace
    ? (me?.hasPermission("UseExternalSounds", channel) ?? false)
    : true;
  const deafened = voice.effectiveSelfDeaf;
  const spaceMuted = voice.spaceMute;

  const query = search.trim().toLowerCase();
  const sounds = app.expressions.all.filter(
    (expression) =>
      expression.type === ExpressionType.Sound &&
      (expression.spaceId || expression.authorId === account?.id) &&
      (!query || expression.name.toLowerCase().includes(query))
  );

  const personal = sounds.filter((sound) => !sound.spaceId).sort(byName);
  const spaceIds = [
    ...new Set(
      sounds.flatMap((sound) => (sound.spaceId ? [String(sound.spaceId)] : []))
    )
  ].sort((first, second) =>
    (app.spaces.get(first)?.name ?? "").localeCompare(
      app.spaces.get(second)?.name ?? ""
    )
  );

  const spaceSection = (spaceId: string): SoundSection => {
    const space = app.spaces.get(spaceId);
    return {
      id: spaceId,
      title: space?.name ?? spaceId,
      icon: <SpaceIcon space={space} size={RAIL_ICON_SIZE} />,
      headerIcon: <SpaceIcon space={space} size={18} />,
      sounds: sounds
        .filter((sound) => String(sound.spaceId) === spaceId)
        .sort(byName),
      locked: spaceId !== currentSpaceId && !canUseExternal
    };
  };

  const isSoundLocked = (sound: Expression) =>
    !!currentSpaceId &&
    String(sound.spaceId ?? "") !== currentSpaceId &&
    !canUseExternal;

  const soundsById = new Map(sounds.map((sound) => [sound.id, sound]));
  const pickSounds = (soundIds: readonly string[], limit?: number) => {
    const picked = soundIds.flatMap((soundId) => {
      const sound = soundsById.get(soundId);
      return sound ? [sound] : [];
    });
    return limit ? picked.slice(0, limit) : picked;
  };

  const shortlistSections: SoundSection[] = query
    ? []
    : [
        {
          id: "favorites",
          title: t("voice.soundboard.favorites"),
          icon: <StarIcon weight="fill" size={RAIL_ICON_SIZE * 0.7} />,
          headerIcon: <StarIcon weight="fill" size={16} />,
          sounds: pickSounds(app.settings?.favoriteSounds ?? []),
          locked: false
        },
        {
          id: "frequent",
          title: t("voice.soundboard.frequentlyUsed"),
          icon: <ClockIcon weight="fill" size={RAIL_ICON_SIZE * 0.7} />,
          headerIcon: <ClockIcon weight="fill" size={16} />,
          sounds: pickSounds(voice.frequentSoundIds, SHORTLIST_SIZE),
          locked: false
        },
        ...(currentSpace
          ? [
              {
                id: "top",
                title: t("voice.soundboard.topSounds", {
                  space: currentSpace.name
                }),
                icon: <TrendUpIcon weight="bold" size={RAIL_ICON_SIZE * 0.7} />,
                headerIcon: <TrendUpIcon weight="bold" size={16} />,
                sounds: pickSounds(topSoundIds, SHORTLIST_SIZE),
                locked: false
              }
            ]
          : [])
      ];

  const sections: SoundSection[] = [
    ...shortlistSections,
    ...(currentSpaceId && spaceIds.includes(currentSpaceId)
      ? [spaceSection(currentSpaceId)]
      : []),
    {
      id: "@me",
      title: t("voice.soundboard.yourSounds"),
      icon: account ? (
        <UserAvatar user={account} size={RAIL_ICON_SIZE} disableContextMenu />
      ) : null,
      headerIcon: account ? (
        <UserAvatar user={account} size={18} disableContextMenu />
      ) : null,
      sounds: personal,
      locked: !!currentSpaceId && !canUseExternal
    },
    ...spaceIds
      .filter((spaceId) => spaceId !== currentSpaceId)
      .map(spaceSection)
  ].filter((section) => section.sounds.length > 0);

  const toggleSection = (sectionId: string) =>
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });

  const jumpTo = (sectionId: string) => {
    setCollapsed((previous) => {
      if (!previous.has(sectionId)) return previous;
      const next = new Set(previous);
      next.delete(sectionId);
      return next;
    });
    sectionRefs.current
      .get(sectionId)
      ?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const getNotice = () => {
    if (!canUseSoundboard) return t("voice.soundboard.noPermission");
    if (deafened) return t("voice.soundboard.undeafenToPlay");
    if (spaceMuted) return t("voice.soundboard.spaceMuted");
    return null;
  };
  const notice = getNotice();
  const playDisabled =
    !channel || !canUseSoundboard || deafened || spaceMuted || isPending;
  const divider = `1px solid ${mixTransparent(typographyColorVar("primary"), 10)}`;

  return (
    <Stack direction="column" width="100%" height="100%" minHeight={0}>
      <Stack
        direction="column"
        spacing={1.5}
        p={2}
        css={{ borderBottom: divider }}
      >
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Input
            type="text"
            fullWidth
            autoFocus
            startDecorator={<MagnifyingGlassIcon />}
            placeholder={t("voice.soundboard.search")}
            aria-label={t("voice.soundboard.search")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <SoundboardVolumeButton />
        </Stack>
        {notice && (
          <Typography level="body-xs" textColor="muted">
            {notice}
          </Typography>
        )}
      </Stack>
      <Stack direction="row" flex={1} minHeight={0}>
        {sections.length > 0 && (
          <Stack
            direction="column"
            alignItems="center"
            spacing={1.5}
            py={2}
            px={1.5}
            css={{ borderRight: divider, overflowY: "auto", flexShrink: 0 }}
          >
            {sections.map((section) => (
              <Tooltip
                key={section.id}
                content={section.title}
                placement="right"
              >
                <button
                  type="button"
                  aria-label={section.title}
                  onClick={() => jumpTo(section.id)}
                  css={{
                    all: "unset",
                    position: "relative",
                    cursor: "pointer",
                    display: "flex",
                    borderRadius: 10,
                    "&:focus-visible": {
                      outline: `2px solid ${theme.colors.primary}`,
                      outlineOffset: 2
                    }
                  }}
                >
                  {section.icon}
                  {section.locked && (
                    <LockSimpleIcon
                      weight="fill"
                      size={14}
                      css={{
                        position: "absolute",
                        right: -2,
                        bottom: -2,
                        padding: 2,
                        borderRadius: "50%",
                        backgroundColor: theme.colors.background
                      }}
                    />
                  )}
                </button>
              </Tooltip>
            ))}
          </Stack>
        )}
        <Stack
          direction="column"
          spacing={2}
          flex={1}
          minWidth={0}
          p={2}
          css={{ overflowY: "auto" }}
        >
          {!isLoading && sections.length === 0 && (
            <Stack
              direction="column"
              spacing={0.5}
              py={6}
              alignItems="center"
              justifyContent="center"
              flex={1}
            >
              <Typography level="body-sm" fontWeight={600}>
                {query
                  ? t("voice.soundboard.noResults")
                  : t("voice.soundboard.empty")}
              </Typography>
              {!query && (
                <Typography
                  level="body-xs"
                  textColor="muted"
                  textAlign="center"
                >
                  {t("voice.soundboard.emptyHint")}
                </Typography>
              )}
            </Stack>
          )}
          {sections.map((section) => {
            const isCollapsed = collapsed.has(section.id);
            return (
              <div
                key={section.id}
                ref={(element) => {
                  if (element) sectionRefs.current.set(section.id, element);
                  else sectionRefs.current.delete(section.id);
                }}
              >
                <Stack direction="column" spacing={1}>
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleSection(section.id)}
                    css={{
                      all: "unset",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: theme.spacing(1),
                      minWidth: 0,
                      "&:focus-visible": {
                        outline: `2px solid ${theme.colors.primary}`,
                        outlineOffset: 2
                      }
                    }}
                  >
                    {section.headerIcon}
                    <Typography
                      level="body-sm"
                      fontWeight={700}
                      textColor="secondary"
                      css={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {section.title}
                    </Typography>
                    {isCollapsed ? (
                      <CaretRightIcon weight="bold" size={12} />
                    ) : (
                      <CaretDownIcon weight="bold" size={12} />
                    )}
                  </button>
                  {!isCollapsed && section.locked && (
                    <Typography level="body-xs" textColor="muted">
                      {t("voice.soundboard.externalLocked")}
                    </Typography>
                  )}
                  {!isCollapsed && (
                    <div
                      css={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                        gap: theme.spacing(1)
                      }}
                    >
                      {section.sounds.map((sound) => (
                        <SoundTile
                          key={sound.id}
                          sound={sound}
                          locked={isSoundLocked(sound)}
                          disabled={playDisabled}
                          previewing={preview.playingId === sound.id}
                          favorite={
                            app.settings?.isFavoriteSound(sound.id) ?? false
                          }
                          onToggleFavorite={() =>
                            app.settings?.toggleFavoriteSound(sound.id)
                          }
                          onPlay={() => playSound(sound.id)}
                          onPreview={() =>
                            preview.toggle(
                              sound.id,
                              sound.soundUrl,
                              sound.volume ?? 1
                            )
                          }
                        />
                      ))}
                    </div>
                  )}
                </Stack>
              </div>
            );
          })}
        </Stack>
      </Stack>
    </Stack>
  );
});

interface Props {
  disabled?: boolean;
  placement?: "call" | "userBar";
}

export const SoundboardPicker = observer(
  ({ disabled, placement = "call" }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const label = t("voice.soundboard.title");
    const inUserBar = placement === "userBar";

    const trigger = (
      <Tooltip content={label} placement="top">
        <IconButton
          size={inUserBar ? undefined : "lg"}
          variant={inUserBar ? "soft" : "plain"}
          disabled={disabled}
          aria-label={label}
          css={inUserBar ? { flex: 1 } : undefined}
        >
          <SmileyIcon weight="fill" />
        </IconButton>
      </Tooltip>
    );

    if (disabled) return trigger;

    return (
      <Popover
        placement={inUserBar ? "right" : "top"}
        align={inUserBar ? "end" : "center"}
        closeOnInteract={false}
        elevation={app.settings?.preferEmbossed ? 5 : 2}
        p={0}
        css={{ width: "36rem", height: "28rem", overflow: "hidden" }}
        triggerCss={
          inUserBar
            ? { flex: 1, display: "flex", "& > :first-child": { flex: 1 } }
            : undefined
        }
        trigger={trigger}
      >
        <SoundboardContent />
      </Popover>
    );
  }
);
