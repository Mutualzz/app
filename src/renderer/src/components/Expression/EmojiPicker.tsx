import {
  type FC,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useRef,
  useState
} from "react";
import { Divider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { GifPicker } from "./GifPicker";
import type { Expression } from "@stores/objects/Expression";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import styled from "@emotion/styled";
import {
  ALL_EMOJIS,
  findEmojiByNative,
  findEmojiByUnified,
  PICKER_CATEGORIES,
  type PickerEmoji,
  searchEmojis
} from "@renderer/utils/emojis/emojiPickerData";
import {
  getSpriteStyle,
  SKIN_TONE_MODIFIERS,
  type SkinTone
} from "@renderer/utils/emojis/emojiSprite";
import { useRecentEmojis } from "@renderer/hooks/useRecentEmojis";
import { useTopExpressions } from "@hooks/useTopExpressions";
import { ExpressionType } from "@mutualzz/types";
import { pickerCategoryKeys } from "@mutualzz/i18n";
import { useMenu } from "@contexts/ContextMenu.context";
import {
  AirplaneIcon,
  ClockIcon,
  FlagIcon,
  ForkKnifeIcon,
  GameControllerIcon,
  HashIcon,
  LightbulbIcon,
  MagnifyingGlassIcon,
  RabbitIcon,
  SmileyIcon,
  StarIcon,
  TrendUpIcon,
  UserIcon,
  UsersIcon,
  XIcon
} from "@phosphor-icons/react";
import { observable } from "mobx";
import { useTranslation } from "react-i18next";
import { Tooltip } from "@components/Tooltip";
import { StickerPicker } from "./StickerPicker";
import { canUseCustomEmoji } from "@utils/index";

const PICKER_WIDTH = 500;
const PICKER_HEIGHT = 500;
const SIDEBAR_WIDTH = 44;
const EMOJI_SIZE = 28;

const categoryLabel = (
  id: string,
  t: (key: string) => string,
  fallback: string
) => {
  const key =
    pickerCategoryKeys[id as keyof typeof pickerCategoryKeys] ??
    pickerCategoryKeys[fallback as keyof typeof pickerCategoryKeys];
  return key ? t(key) : fallback;
};

const CLAP_COORDS: Record<string, { sheetX: number; sheetY: number }> = {
  default: { sheetX: 13, sheetY: 11 },
  "1F3FB": { sheetX: 13, sheetY: 12 },
  "1F3FC": { sheetX: 13, sheetY: 13 },
  "1F3FD": { sheetX: 13, sheetY: 14 },
  "1F3FE": { sheetX: 13, sheetY: 15 },
  "1F3FF": { sheetX: 13, sheetY: 16 }
};

const STANDARD_CATEGORY_ICONS: Record<string, FC<any>> = {
  "Smileys & Emotion": SmileyIcon,
  "People & Body": UsersIcon,
  "Animals & Nature": RabbitIcon,
  "Food & Drink": ForkKnifeIcon,
  "Travel & Places": AirplaneIcon,
  Activities: GameControllerIcon,
  Objects: LightbulbIcon,
  Symbols: HashIcon,
  Flags: FlagIcon
};

type TopTab = "emoji" | "gifs" | "stickers";

const PickerContainer = styled("div")({
  width: PICKER_WIDTH,
  height: PICKER_HEIGHT,
  display: "flex",
  flexDirection: "column",
  overflow: "hidden",
  borderRadius: 12
});

const TopTabBar = styled(Stack)(({ theme }) => ({
  borderBottom: `1px solid ${theme.colors.surface}`,
  flexShrink: 0
}));

const TopTabButton = styled("button")<{ active?: boolean }>(
  ({ theme, active }) => ({
    flex: 1,
    padding: `${theme.spacing(2.5)} 0`,
    background: "none",
    border: "none",
    borderBottom: `2px solid ${active ? theme.colors.primary : "transparent"}`,
    color: active ? theme.colors.primary : theme.typography.colors.muted,
    fontSize: 13,
    fontWeight: active ? 600 : 400,
    cursor: "pointer",
    transition: "all 0.15s ease",
    "&:hover": { color: theme.typography.colors.secondary }
  })
);

const SearchInput = styled("input")(({ theme }) => ({
  width: "100%",
  background: "transparent",
  border: "none",
  outline: "none",
  fontSize: 13,
  color: theme.typography.colors.primary,
  "::placeholder": { color: theme.typography.colors.muted }
}));

const SearchWrapper = styled(Stack)(({ theme }) => ({
  borderRadius: 8,
  padding: `${theme.spacing(1.5)} ${theme.spacing(2.5)}`,
  gap: theme.spacing(1.5),
  alignItems: "center",
  background: theme.colors.surface,
  flex: 1
}));

const BodyRow = styled(Stack)({
  flex: 1,
  minHeight: 0,
  overflow: "hidden"
});

const Sidebar = styled(Stack)(({ theme }) => ({
  width: SIDEBAR_WIDTH,
  flexShrink: 0,
  overflowY: "auto",
  overflowX: "hidden",
  borderRight: `1px solid ${theme.colors.surface}`,
  padding: `${theme.spacing(1)} 0`,
  gap: theme.spacing(0.5),
  scrollbarWidth: "none",
  "&::-webkit-scrollbar": { display: "none" },
  alignItems: "center"
}));

const SidebarBtn = styled("button")<{ active?: boolean }>(
  ({ theme, active }) => ({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 32,
    height: 32,
    padding: 0,
    background: active ? `${theme.colors.primary}25` : "transparent",
    border: `2px solid ${active ? theme.colors.primary : "transparent"}`,
    borderRadius: 8,
    cursor: "pointer",
    transition: "all 0.1s ease",
    flexShrink: 0,
    color: active ? theme.colors.primary : theme.typography.colors.muted,
    "&:hover": {
      background: theme.colors.surface,
      color: theme.typography.colors.secondary
    }
  })
);

const ScrollArea = styled("div")(({ theme }) => ({
  flex: 1,
  overflowY: "auto",
  overflowX: "hidden",
  padding: `0 ${theme.spacing(2)} ${theme.spacing(2)}`,
  scrollbarWidth: "thin",
  "&::-webkit-scrollbar": { width: 4 }
}));

const EmojiGrid = styled("div")(({ theme }) => ({
  display: "flex",
  flexWrap: "wrap",
  gap: theme.spacing(0.5)
}));

const EmojiBtn = styled("button")(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: EMOJI_SIZE + 6,
  height: EMOJI_SIZE + 6,
  padding: 3,
  background: "transparent",
  border: "none",
  borderRadius: 6,
  cursor: "pointer",
  transition: "background 0.1s ease",
  flexShrink: 0,
  "&:hover": { background: theme.colors.surface }
}));

const SectionLabel = styled(Typography)(({ theme }) => ({
  display: "block",
  padding: `${theme.spacing(2.5)} ${theme.spacing(0.5)} ${theme.spacing(1)}`,
  fontSize: 11,
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.05em"
}));

const CustomEmojiImg = styled("img")({
  width: EMOJI_SIZE,
  height: EMOJI_SIZE,
  objectFit: "contain",
  borderRadius: 4
});

const SkinTonePopover = styled(Stack)(({ theme }) => ({
  position: "absolute",
  right: 28,
  top: "50%",
  transform: "translateY(-50%)",
  background: theme.colors.background,
  borderRadius: 20,
  padding: `${theme.spacing(1)} ${theme.spacing(2)}`,
  boxShadow: "0 2px 12px rgba(0,0,0,0.25)",
  zIndex: 10,
  gap: theme.spacing(1),
  alignItems: "center",
  border: `1px solid ${theme.colors.surface}`
}));

const SkinToneBtn = styled("button")<{ active?: boolean }>(
  ({ theme, active }) => ({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: 28,
    height: 28,
    padding: 0,
    background: active ? theme.colors.surface : "transparent",
    border: `2px solid ${active ? theme.colors.primary : "transparent"}`,
    borderRadius: 6,
    cursor: "pointer",
    transition: "all 0.1s ease",
    flexShrink: 0,
    "&:hover": { background: theme.colors.surface }
  })
);

const SpriteEmoji = ({
  sheetX,
  sheetY,
  title
}: {
  sheetX: number;
  sheetY: number;
  title: string;
}) => {
  return (
    <span
      style={getSpriteStyle(sheetX, sheetY, EMOJI_SIZE)}
      title={title}
      aria-label={title}
    />
  );
};

const SidebarButton = ({
  active,
  label,
  onClick,
  children
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}) => {
  return (
    <Tooltip placement="right" content={label}>
      <SidebarBtn active={active} onClick={onClick}>
        {children}
      </SidebarBtn>
    </Tooltip>
  );
};

type ShortlistEmojiItem =
  | {
      kind: "standard";
      emoji: PickerEmoji;
      sheetX: number;
      sheetY: number;
      skinTone: string | null;
    }
  | {
      kind: "custom";
      id: string;
      name: string;
      url: string;
      animated: boolean;
    };

export interface EmojiPickerProps {
  onSelectEmoji?: (emoji: PickerEmoji, skinTone: SkinTone) => void;
  onSelectCustomEmoji?: (emoji: Expression) => void;
  onSelectGif?: (gif: {
    id: string;
    title: string;
    url: string;
    slug: string;
    preview: string;
    width: number;
    height: number;
  }) => void;
  onSelectSticker?: (sticker: Expression) => void;
  pickerRef?: RefObject<HTMLDivElement>;
  activeTab: TopTab;
  onTabChange: (tab: TopTab) => void;

  disableEmoji?: boolean;
  disableGif?: boolean;
  disableStickers?: boolean;
  customEmojiFilter?: (emoji: Expression) => boolean;
}

export const EmojiPicker = observer(
  ({
    onSelectEmoji,
    onSelectCustomEmoji,
    onSelectGif,
    onSelectSticker,
    pickerRef,
    activeTab,
    onTabChange,

    disableEmoji,
    disableGif,
    disableStickers,
    customEmojiFilter
  }: EmojiPickerProps) => {
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const app = useAppStore();
    const { recents, addRecentStandard, addRecentCustom } = useRecentEmojis();
    const { openContextMenu } = useMenu();

    const [search, setSearch] = useState("");
    const [activeCategoryId, setActiveCategoryId] = useState<string>("recent");
    const [skinTone, setSkinTone] = useState<SkinTone>(null);
    const [showSkinTones, setShowSkinTones] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    const channel = app.channels.active;
    const me = channel?.spaceId
      ? app.spaces.get(channel.spaceId)?.members.me
      : null;
    const joinedSpaceIds = app.spaces.all.map((space) => space.id);

    const canUseEmoji = (emoji: Expression) =>
      customEmojiFilter
        ? customEmojiFilter(emoji)
        : canUseCustomEmoji(
            app.account?.id ?? "",
            emoji,
            me,
            channel,
            joinedSpaceIds
          );

    const myEmojis = app.expressions.emojis
      .filter((e) => !e.spaceId)
      .filter((e) => e.authorId === app.account?.id)
      .filter((e) => e.type === ExpressionType.Emoji)
      .filter(canUseEmoji);

    const spaceEmojiGroups = app.spaces.all
      .map((space) => ({
        space,
        emojis: Array.from(space.expressions.values())
          .filter((e) => e.type === ExpressionType.Emoji)
          .filter(canUseEmoji)
      }))
      .filter((g) => g.emojis.length > 0);

    const hasCustom = myEmojis.length > 0 || spaceEmojiGroups.length > 0;
    const allCustom = [
      ...myEmojis,
      ...spaceEmojiGroups.flatMap((g) => g.emojis)
    ];

    const customSearchResults = search
      ? allCustom.filter((e) =>
          e.name.toLowerCase().includes(search.toLowerCase().trim())
        )
      : [];
    const standardSearchResults = search ? searchEmojis(search) : [];
    const totalSearchResults =
      customSearchResults.length + standardSearchResults.length;

    const topSpace = channel?.spaceId ? app.spaces.get(channel.spaceId) : null;
    const { emojis: topEmojis } = useTopExpressions(topSpace?.id);

    const recentItems = recents
      .map((r) => {
        if (r.type === "standard") {
          const emoji = ALL_EMOJIS.find((e) => e.unified === r.unified);
          if (!emoji) return null;
          const tone = r.skinTone ?? null;
          const variant = tone ? emoji.skinVariations?.[tone] : null;
          return {
            kind: "standard",
            emoji,
            sheetX: variant ? variant.sheetX : emoji.sheetX,
            sheetY: variant ? variant.sheetY : emoji.sheetY,
            skinTone: tone
          };
        }
        const liveEmoji = allCustom.find((emoji) => emoji.id === r.id);
        if (!liveEmoji) return null;
        return {
          kind: "custom",
          id: liveEmoji.id,
          name: liveEmoji.name,
          url: liveEmoji.url,
          animated: liveEmoji.animated
        };
      })
      .filter(Boolean) as ShortlistEmojiItem[];

    const topEmojiItems = topEmojis.flatMap(
      (topEmoji): ShortlistEmojiItem[] => {
        if (topEmoji.type === "unicode") {
          const found = findEmojiByNative(topEmoji.value);
          if (!found) return [];
          const variation = found.skinTone
            ? found.emoji.skinVariations?.[found.skinTone]
            : null;
          return [
            {
              kind: "standard",
              emoji: found.emoji,
              sheetX: variation ? variation.sheetX : found.emoji.sheetX,
              sheetY: variation ? variation.sheetY : found.emoji.sheetY,
              skinTone: found.skinTone
            }
          ];
        }
        const liveEmoji = allCustom.find((emoji) => emoji.id === topEmoji.id);
        if (!liveEmoji) return [];
        return [
          {
            kind: "custom",
            id: liveEmoji.id,
            name: liveEmoji.name,
            url: liveEmoji.url,
            animated: liveEmoji.animated
          }
        ];
      }
    );

    const handleSelectEmoji = useCallback(
      (emoji: PickerEmoji, tone?: SkinTone) => {
        const resolvedTone =
          tone === undefined ? (emoji.hasSkinTones ? skinTone : null) : tone;
        addRecentStandard(emoji.unified, resolvedTone);
        onSelectEmoji?.(emoji, resolvedTone);
      },
      [skinTone, addRecentStandard, onSelectEmoji]
    );

    const handleSelectCustomEmoji = useCallback(
      (emoji: Expression) => {
        addRecentCustom(emoji.id, emoji.name, emoji.url, emoji.animated);
        onSelectCustomEmoji?.(emoji);
      },
      [addRecentCustom, onSelectCustomEmoji]
    );

    const openStandardCtx = (
      e: MouseEvent,
      emoji: PickerEmoji,
      tone: SkinTone
    ) => {
      e.preventDefault();
      openContextMenu(e, {
        type: "emoji",
        kind: "standard",
        emoji,
        skinTone: tone
      });
    };

    const openCustomCtx = (e: MouseEvent, emoji: Expression) => {
      e.preventDefault();
      openContextMenu(e, {
        type: "emoji",
        kind: "custom",
        id: emoji.id,
        name: emoji.name,
        url: emoji.url,
        animated: emoji.animated
      });
    };

    const openCustomCtxFromRecent = (
      e: MouseEvent,
      item: { id: string; name: string; url: string; animated: boolean }
    ) => {
      e.preventDefault();
      openContextMenu(e, {
        type: "emoji",
        kind: "custom",
        id: item.id,
        name: item.name,
        url: item.url,
        animated: item.animated
      });
    };

    const scrollToCategory = (catId: string) => {
      setSearch("");
      setActiveCategoryId(catId);
      setTimeout(() => {
        const el = scrollRef.current?.querySelector(
          `[data-category="${catId}"]`
        );
        if (el) el.scrollIntoView({ block: "start", behavior: "smooth" });
      }, 10);
    };

    const handleSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Escape") {
        setSearch("");
        searchRef.current?.blur();
      }
    };

    const favoriteEmojiKeys =
      app.settings?.favoriteEmojis ?? observable.array<string>();

    const favoriteEmojiItems = favoriteEmojiKeys
      .map((key) => {
        if (key.startsWith("custom:")) {
          const id = key.slice(7);
          const emoji = allCustom.find((e) => e.id === id);
          if (!emoji) return null;
          return {
            kind: "custom",
            id: emoji.id,
            name: emoji.name,
            url: emoji.url,
            animated: emoji.animated
          };
        }
        const [unified, skinToneKey] = key.split(":");
        const tone = (skinToneKey || null) as SkinTone;
        const emoji = findEmojiByUnified(unified)?.emoji;
        if (!emoji) return null;
        const variant = tone ? emoji.skinVariations?.[tone] : null;
        return {
          kind: "standard",
          key,
          emoji,
          sheetX: variant ? variant.sheetX : emoji.sheetX,
          sheetY: variant ? variant.sheetY : emoji.sheetY,
          tone
        };
      })
      .filter(Boolean) as (
      | {
          kind: "standard";
          key: string;
          emoji: PickerEmoji;
          sheetX: number;
          sheetY: number;
          tone: SkinTone;
        }
      | {
          kind: "custom";
          id: string;
          name: string;
          url: string;
          animated: boolean;
        }
    )[];

    const renderShortlistItem = (item: ShortlistEmojiItem, key: string) =>
      item.kind === "standard" ? (
        <EmojiBtn
          key={key}
          onClick={() =>
            handleSelectEmoji(item.emoji, item.skinTone as SkinTone)
          }
          onContextMenu={(event) =>
            openStandardCtx(event, item.emoji, item.skinTone as SkinTone)
          }
          title={`:${item.emoji.shortName}:`}
        >
          <SpriteEmoji
            sheetX={item.sheetX}
            sheetY={item.sheetY}
            title={`:${item.emoji.shortName}:`}
          />
        </EmojiBtn>
      ) : (
        <EmojiBtn
          key={key}
          onClick={() => {
            const live = allCustom.find((emoji) => emoji.id === item.id);
            if (live) handleSelectCustomEmoji(live);
          }}
          onContextMenu={(event) => openCustomCtxFromRecent(event, item)}
          title={`:${item.name}:`}
        >
          <CustomEmojiImg src={item.url} alt={item.name} draggable={false} />
        </EmojiBtn>
      );

    const clapCoords = CLAP_COORDS[skinTone ?? "default"];

    const sidebarItems = [
      ...(favoriteEmojiItems.length > 0
        ? [
            {
              id: "favorites",
              label: t("picker.favorites"),
              renderIcon: () => <StarIcon size={16} />
            }
          ]
        : []),
      ...(recentItems.length > 0
        ? [
            {
              id: "recent",
              label: t("picker.recentlyUsed"),
              renderIcon: () => <ClockIcon size={16} />
            }
          ]
        : []),
      ...(topSpace && topEmojiItems.length > 0
        ? [
            {
              id: "top",
              label: t("picker.topEmojis", { space: topSpace.name }),
              renderIcon: () => <TrendUpIcon size={16} />
            }
          ]
        : []),
      ...(myEmojis.length > 0
        ? [
            {
              id: "my-emojis",
              label: t("picker.yourEmojis"),
              renderIcon: () => <UserIcon size={16} />
            }
          ]
        : []),
      ...spaceEmojiGroups.map(({ space }) => ({
        id: `space-${space.id}`,
        label: space.name,
        renderIcon: () => (
          <SpaceIcon space={space} size={22} css={{ borderRadius: 6 }} />
        )
      })),
      ...(hasCustom ? [null] : []),
      ...PICKER_CATEGORIES.map((c) => {
        const Icon = STANDARD_CATEGORY_ICONS[c.id] ?? HashIcon;
        return {
          id: c.id,
          label: categoryLabel(c.id, t, c.name),
          renderIcon: () => <Icon size={22} />
        };
      })
    ];

    const tabs = ["emoji", "gifs", "stickers"].filter((tab) => {
      if (tab === "emoji") return !disableEmoji;
      if (tab === "gifs") return !disableGif;
      if (tab === "stickers") return !disableStickers;
      return true;
    });

    return (
      <Paper
        ref={pickerRef}
        elevation={app.settings?.preferEmbossed ? 4 : 1}
        borderRadius={12}
        css={{ overflow: "hidden" }}
      >
        <PickerContainer>
          <TopTabBar direction="row">
            {(tabs as TopTab[]).map((tab) => (
              <TopTabButton
                key={tab}
                active={activeTab === tab}
                onClick={() => onTabChange(tab)}
              >
                {tab === "emoji"
                  ? t("picker.tabs.emoji")
                  : tab === "gifs"
                    ? t("picker.tabs.gifs")
                    : t("picker.tabs.stickers")}
              </TopTabButton>
            ))}
          </TopTabBar>

          {activeTab === "gifs" ? (
            <GifPicker onSelectGif={onSelectGif} />
          ) : activeTab === "stickers" ? (
            <StickerPicker onSelectSticker={onSelectSticker} />
          ) : (
            <>
              <Stack
                direction="row"
                alignItems="center"
                gap={2}
                pt={2}
                px={2}
                pb={1.5}
                flexShrink={0}
              >
                <SearchWrapper direction="row">
                  <MagnifyingGlassIcon
                    size={14}
                    color={theme.typography.colors.muted}
                  />
                  <SearchInput
                    ref={searchRef}
                    placeholder={t("picker.searchEmojis")}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={handleSearchKey}
                  />
                  {search && (
                    <IconButton
                      variant="plain"
                      size={12}
                      padding="2px"
                      onClick={() => setSearch("")}
                    >
                      <XIcon size={12} />
                    </IconButton>
                  )}
                </SearchWrapper>

                <Stack
                  alignItems="center"
                  justifyContent="center"
                  position="relative"
                  flexShrink={0}
                >
                  <SkinToneBtn
                    active={false}
                    onClick={() => setShowSkinTones((v) => !v)}
                    title={t("picker.skinTone")}
                  >
                    <SpriteEmoji
                      sheetX={clapCoords.sheetX}
                      sheetY={clapCoords.sheetY}
                      title={t("picker.skinTone")}
                    />
                  </SkinToneBtn>
                  {showSkinTones && (
                    <SkinTonePopover direction="row">
                      <SkinToneBtn
                        active={skinTone === null}
                        onClick={() => {
                          setSkinTone(null);
                          setShowSkinTones(false);
                        }}
                      >
                        <SpriteEmoji
                          sheetX={CLAP_COORDS.default.sheetX}
                          sheetY={CLAP_COORDS.default.sheetY}
                          title={t("picker.skinToneDefault")}
                        />
                      </SkinToneBtn>
                      {SKIN_TONE_MODIFIERS.map((tone) => (
                        <SkinToneBtn
                          key={tone}
                          active={skinTone === tone}
                          onClick={() => {
                            setSkinTone(tone);
                            setShowSkinTones(false);
                          }}
                        >
                          <SpriteEmoji
                            sheetX={CLAP_COORDS[tone].sheetX}
                            sheetY={CLAP_COORDS[tone].sheetY}
                            title={tone}
                          />
                        </SkinToneBtn>
                      ))}
                    </SkinTonePopover>
                  )}
                </Stack>
              </Stack>

              <BodyRow direction="row">
                {!search && (
                  <Sidebar direction="column">
                    {sidebarItems.map((item, i) =>
                      item === null ? (
                        <Divider
                          key={`divider-${i}`}
                          lineColor="neutral"
                          css={{
                            margin: `${theme.spacing(1)} ${theme.spacing(1.5)}`,
                            opacity: 0.3,
                            width: `calc(100% - ${theme.spacing(3)})`
                          }}
                        />
                      ) : (
                        <SidebarButton
                          key={item.id}
                          active={activeCategoryId === item.id}
                          label={item.label}
                          onClick={() => scrollToCategory(item.id)}
                        >
                          {item.renderIcon()}
                        </SidebarButton>
                      )
                    )}
                  </Sidebar>
                )}

                <ScrollArea ref={scrollRef}>
                  {search ? (
                    <>
                      <SectionLabel textColor="muted">
                        {totalSearchResults
                          ? t("picker.results", { count: totalSearchResults })
                          : t("picker.noResults")}
                      </SectionLabel>

                      {customSearchResults.length > 0 && (
                        <>
                          <SectionLabel textColor="muted">
                            {t("picker.custom")}
                          </SectionLabel>
                          <EmojiGrid>
                            {customSearchResults.map((emoji) => (
                              <EmojiBtn
                                key={emoji.id}
                                onClick={() => handleSelectCustomEmoji(emoji)}
                                onContextMenu={(e) => openCustomCtx(e, emoji)}
                                title={`:${emoji.name}:`}
                              >
                                <CustomEmojiImg
                                  src={emoji.url}
                                  alt={emoji.name}
                                  draggable={false}
                                />
                              </EmojiBtn>
                            ))}
                          </EmojiGrid>
                        </>
                      )}

                      {standardSearchResults.length > 0 && (
                        <>
                          {customSearchResults.length > 0 && (
                            <SectionLabel textColor="muted">
                              {t("picker.standard")}
                            </SectionLabel>
                          )}
                          <EmojiGrid>
                            {standardSearchResults.map((emoji) => {
                              const tone = emoji.hasSkinTones ? skinTone : null;
                              const variant = tone
                                ? emoji.skinVariations?.[tone]
                                : null;
                              return (
                                <EmojiBtn
                                  key={emoji.unified}
                                  onClick={() => handleSelectEmoji(emoji, tone)}
                                  onContextMenu={(e) =>
                                    openStandardCtx(e, emoji, tone)
                                  }
                                  title={`:${emoji.shortName}:`}
                                >
                                  <SpriteEmoji
                                    sheetX={
                                      variant ? variant.sheetX : emoji.sheetX
                                    }
                                    sheetY={
                                      variant ? variant.sheetY : emoji.sheetY
                                    }
                                    title={`:${emoji.shortName}:`}
                                  />
                                </EmojiBtn>
                              );
                            })}
                          </EmojiGrid>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      {favoriteEmojiItems.length > 0 && (
                        <div data-category="favorites">
                          <SectionLabel textColor="muted">
                            {t("picker.favorites")}
                          </SectionLabel>
                          <EmojiGrid>
                            {favoriteEmojiItems.map((item) =>
                              item.kind === "standard" ? (
                                <EmojiBtn
                                  key={`fav-std-${item.key}`}
                                  onClick={() =>
                                    handleSelectEmoji(item.emoji, item.tone)
                                  }
                                  onContextMenu={(e) =>
                                    openStandardCtx(e, item.emoji, item.tone)
                                  }
                                  title={`:${item.emoji.shortName}:`}
                                >
                                  <SpriteEmoji
                                    sheetX={item.sheetX}
                                    sheetY={item.sheetY}
                                    title={`:${item.emoji.shortName}:`}
                                  />
                                </EmojiBtn>
                              ) : (
                                <EmojiBtn
                                  key={`fav-custom-${item.id}`}
                                  onClick={() => {
                                    const live = allCustom.find(
                                      (e) => e.id === item.id
                                    );
                                    if (live) handleSelectCustomEmoji(live);
                                  }}
                                  onContextMenu={(e) =>
                                    openCustomCtxFromRecent(e, item)
                                  }
                                  title={`:${item.name}:`}
                                >
                                  <CustomEmojiImg
                                    src={item.url}
                                    alt={item.name}
                                    draggable={false}
                                  />
                                </EmojiBtn>
                              )
                            )}
                          </EmojiGrid>
                        </div>
                      )}
                      {recentItems.length > 0 && (
                        <div data-category="recent">
                          <SectionLabel textColor="muted">
                            {t("picker.recentlyUsed")}
                          </SectionLabel>
                          <EmojiGrid>
                            {recentItems.map((item, i) =>
                              renderShortlistItem(item, `recent-${i}`)
                            )}
                          </EmojiGrid>
                        </div>
                      )}
                      {topSpace && topEmojiItems.length > 0 && (
                        <div data-category="top">
                          <SectionLabel textColor="muted">
                            {t("picker.topEmojis", { space: topSpace.name })}
                          </SectionLabel>
                          <EmojiGrid>
                            {topEmojiItems.map((item, i) =>
                              renderShortlistItem(item, `top-${i}`)
                            )}
                          </EmojiGrid>
                        </div>
                      )}

                      {myEmojis.length > 0 && (
                        <div data-category="my-emojis">
                          <SectionLabel textColor="muted">
                            {t("picker.yourEmojis")}
                          </SectionLabel>
                          <EmojiGrid>
                            {myEmojis.map((emoji) => (
                              <EmojiBtn
                                key={emoji.id}
                                onClick={() => handleSelectCustomEmoji(emoji)}
                                onContextMenu={(e) => openCustomCtx(e, emoji)}
                                title={`:${emoji.name}:`}
                              >
                                <CustomEmojiImg
                                  src={emoji.url}
                                  alt={emoji.name}
                                  draggable={false}
                                />
                              </EmojiBtn>
                            ))}
                          </EmojiGrid>
                        </div>
                      )}

                      {spaceEmojiGroups.map(({ space, emojis }) => (
                        <div key={space.id} data-category={`space-${space.id}`}>
                          <Stack
                            direction="row"
                            alignItems="center"
                            gap={1.5}
                            pt={2.5}
                            px={0.5}
                            pb={1}
                          >
                            <SectionLabel
                              textColor="muted"
                              css={{ padding: 0 }}
                            >
                              {space.name}
                            </SectionLabel>
                          </Stack>
                          <EmojiGrid>
                            {emojis.map((emoji) => (
                              <EmojiBtn
                                key={emoji.id}
                                onClick={() => handleSelectCustomEmoji(emoji)}
                                onContextMenu={(e) => openCustomCtx(e, emoji)}
                                title={`:${emoji.name}:`}
                              >
                                <CustomEmojiImg
                                  src={emoji.url}
                                  alt={emoji.name}
                                  draggable={false}
                                />
                              </EmojiBtn>
                            ))}
                          </EmojiGrid>
                        </div>
                      ))}

                      {hasCustom && (
                        <Divider
                          lineColor="neutral"
                          css={{
                            margin: `${theme.spacing(2)} 0`,
                            opacity: 0.3
                          }}
                        />
                      )}

                      {PICKER_CATEGORIES.map((category) => (
                        <div key={category.id} data-category={category.id}>
                          <SectionLabel textColor="muted">
                            {categoryLabel(category.id, t, category.name)}
                          </SectionLabel>
                          <EmojiGrid>
                            {category.emojis.map((emoji) => {
                              const tone = emoji.hasSkinTones ? skinTone : null;
                              const variant = tone
                                ? emoji.skinVariations?.[tone]
                                : null;
                              return (
                                <EmojiBtn
                                  key={emoji.unified}
                                  onClick={() => handleSelectEmoji(emoji, tone)}
                                  onContextMenu={(e) =>
                                    openStandardCtx(e, emoji, tone)
                                  }
                                  title={`:${emoji.shortName}:`}
                                >
                                  <SpriteEmoji
                                    sheetX={
                                      variant ? variant.sheetX : emoji.sheetX
                                    }
                                    sheetY={
                                      variant ? variant.sheetY : emoji.sheetY
                                    }
                                    title={`:${emoji.shortName}:`}
                                  />
                                </EmojiBtn>
                              );
                            })}
                          </EmojiGrid>
                        </div>
                      ))}
                    </>
                  )}
                </ScrollArea>
              </BodyRow>
            </>
          )}
        </PickerContainer>
      </Paper>
    );
  }
);

EmojiPicker.displayName = "EmojiPicker";
