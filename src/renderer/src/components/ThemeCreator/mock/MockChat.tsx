import { IconButton } from "@components/IconButton";
import { Link } from "@components/Link";
import {
  MessageBase,
  MessageContent,
  MessageInfo
} from "@components/Message/MessageBase";
import { MessageDateSeparator } from "@components/Message/MessageDateSeparator";
import { MessageReactionEmoji } from "@components/Message/MessageReactionEmoji";
import { calendarStrings } from "@mutualzz/client";
import { formatColor, styled, themeColorVar } from "@mutualzz/ui-core";
import { IconSlot, Paper, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  GifIcon,
  PlusIcon,
  PushPinIcon,
  SmileyIcon,
  StickerIcon
} from "@phosphor-icons/react";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { interpolateNodes, nameToken } from "@utils/interpolateNodes";
import { MockMessage } from "./MockMessage";
import { PreviewAvatar, PreviewName } from "./MockParts";
import { MOCK_FONT_URL } from "./mockData";
import type { PreviewPeople } from "./usePreviewData";

const ReactionPill = styled("button")<{ active?: boolean }>(
  ({ theme, active }) => ({
    display: "inline-flex",
    alignItems: "center",
    gap: theme.spacing(1.5),
    height: 28,
    padding: `0 ${theme.spacing(2)}`,
    borderRadius: 8,
    border: `1px solid ${
      active
        ? theme.colors.primary
        : formatColor(theme.colors.neutral, { alpha: 24, format: "hexa" })
    }`,
    background: active
      ? formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
      : formatColor(theme.colors.surface, { alpha: 80, format: "hexa" }),
    cursor: "pointer",
    transition: "background 120ms ease, border-color 120ms ease",

    "&:hover": {
      background: active
        ? formatColor(theme.colors.primary, { alpha: 28, format: "hexa" })
        : formatColor(theme.colors.neutral, { alpha: 12, format: "hexa" })
    }
  })
);

const mockReactions = [
  { value: "🎨", count: 3, me: true },
  { value: "🔥", count: 1, me: false }
];

const MOCK_ACCENT = "#8b5cf6";
const MOCK_CODE_SNIPPET = `--accent: ${MOCK_ACCENT};\n--surface: #1e1f22;`;

const MessageGroupGap = ({ children }: { children: ReactNode }) => (
  <div css={{ paddingBottom: "var(--message-density-group-gap, 0.375rem)" }}>
    {children}
  </div>
);

interface Props {
  embossed: boolean;
  people: PreviewPeople;
  channelName: string;
}

export const MockChat = ({ embossed, people, channelName }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const { theme } = useTheme();
  const surfaceVariant = embossed ? "elevation" : "outlined";
  const hasWallpaper = Boolean(theme.backgroundImageUrl);
  const composerElevation = embossed ? 5 : 1;
  const time = dayjs().hour(12).minute(30).calendar(undefined, calendarStrings);
  const announcementContent = [
    `## [effect=glow]${t("themeCreator.mock.messages.announcement")}[/effect]`,
    `- ${t("themeCreator.mock.messages.announcementFirst")}`,
    `- ${t("themeCreator.mock.messages.announcementSecond")}`
  ].join("\n");
  const quoteContent = [
    `> ${t("themeCreator.mock.messages.first")}`,
    t("themeCreator.mock.messages.third", {
      spoiler: `||${t("themeCreator.mock.messages.thirdSpoiler")}||`
    })
  ].join("\n");
  const codeContent = [
    t("themeCreator.mock.messages.fourth", { accent: `\`${MOCK_ACCENT}\`` }),
    "```css",
    MOCK_CODE_SNIPPET,
    "```"
  ].join("\n");

  return (
    <Paper
      surfaceRole={hasWallpaper ? "content" : undefined}
      variant={surfaceVariant}
      elevation={0}
      direction="column"
      flex="1 1 auto"
      position="relative"
      overflow="hidden"
      minHeight={0}
      minWidth={0}
      borderLeft="0 !important"
      borderRight="0 !important"
      borderBottom="0 !important"
      borderRadius={0}
      css={
        hasWallpaper
          ? {
              paddingLeft: theme.spacing(3),
              paddingRight: theme.spacing(3.5),
              paddingBottom: theme.spacing(3.5)
            }
          : undefined
      }
    >
      <Stack
        direction="column-reverse"
        flex="1 1 auto"
        minHeight={0}
        css={{ overflowX: "hidden", overflowY: "auto" }}
      >
        <Stack direction="column" flexShrink={0}>
          <MessageDateSeparator date={new Date()} />

          <MessageGroupGap>
            <MockMessage
              person={people.charlie}
              time={time}
              content={announcementContent}
            />
          </MessageGroupGap>

          <MessageGroupGap>
            <MockMessage
              person={people.alice}
              time={time}
              content={t("themeCreator.mock.messages.first")}
            >
              <Stack direction="row" spacing={0.75} flexWrap="wrap" mt={0.5}>
                {mockReactions.map((reaction) => (
                  <ReactionPill key={reaction.value} active={reaction.me}>
                    <MessageReactionEmoji
                      emoji={{ type: "unicode", value: reaction.value }}
                    />
                    <Typography
                      level="body-xs"
                      textColor={reaction.me ? "primary" : "muted"}
                    >
                      {reaction.count}
                    </Typography>
                  </ReactionPill>
                ))}
              </Stack>
            </MockMessage>
          </MessageGroupGap>

          <MessageGroupGap>
            <MockMessage
              person={people.bob}
              time={time}
              content={`${t("themeCreator.mock.messages.second")} ${MOCK_FONT_URL}`}
              mentionsYou
              reply={{
                person: people.alice,
                content: t("themeCreator.mock.messages.first")
              }}
            >
              <Stack pb={0.25}>
                <Paper
                  variant={surfaceVariant}
                  direction="column"
                  width="27rem"
                  maxWidth="100%"
                  borderRadius={6}
                  p={2}
                  spacing={1}
                  css={{
                    borderLeft: `4px solid ${themeColorVar("primary")} !important`
                  }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    minWidth={0}
                  >
                    <Link href={MOCK_FONT_URL} underline="hover">
                      <Typography
                        level="body-xs"
                        textColor="secondary"
                        whiteSpace="nowrap"
                        overflow="hidden"
                        textOverflow="ellipsis"
                      >
                        {t("themeCreator.mock.embed.siteName")}
                      </Typography>
                    </Link>
                  </Stack>
                  <Link href={MOCK_FONT_URL} underline="hover">
                    <Typography fontWeight="bold" textColor="inherit">
                      {t("themeCreator.mock.embed.title")}
                    </Typography>
                  </Link>
                  <Typography
                    level="body-sm"
                    textColor="secondary"
                    css={{
                      display: "-webkit-box",
                      WebkitLineClamp: 4,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden"
                    }}
                  >
                    {t("themeCreator.mock.embed.description")}
                  </Typography>
                </Paper>
              </Stack>
            </MockMessage>
          </MessageGroupGap>

          <MessageGroupGap>
            <MessageBase header system>
              <MessageInfo>
                <IconSlot size={20}>
                  <PushPinIcon weight="fill" />
                </IconSlot>
              </MessageInfo>
              <MessageContent>
                <Typography level="body-sm" textColor="secondary">
                  {interpolateNodes(
                    tChat("system.pinnedMessage", { name: nameToken(0) }),
                    [<PreviewName key="pinned-by" person={people.charlie} />]
                  )}
                </Typography>
              </MessageContent>
            </MessageBase>
          </MessageGroupGap>

          <MessageGroupGap>
            <MockMessage
              person={people.dana}
              time={time}
              content={quoteContent}
              showToolbar
            />
          </MessageGroupGap>

          <MessageGroupGap>
            <MockMessage
              person={people.alice}
              time={time}
              content={codeContent}
            />
            <MockMessage
              person={people.alice}
              time={time}
              content={t("themeCreator.mock.messages.failed")}
              grouped
              failed
            />
          </MessageGroupGap>

          <div style={{ height: 30 }} />
        </Stack>
      </Stack>

      <Stack
        direction="column"
        spacing={0}
        ml={hasWallpaper ? 0 : 1.25}
        mr={hasWallpaper ? 0 : 1.75}
        mb={hasWallpaper ? 0 : 3.5}
        css={{
          flexShrink: 0,
          fontSize: "calc(1em * var(--chat-font-scale, 1))"
        }}
      >
        <Paper
          variant={surfaceVariant}
          borderTopLeftRadius={6}
          borderTopRightRadius={6}
          elevation={composerElevation}
          p={1.25}
          alignItems="center"
          spacing={0.75}
        >
          <Stack direction="row" spacing={-2.5}>
            <PreviewAvatar person={people.bob} size={28} />
          </Stack>
          <Typography
            textColor="secondary"
            css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
          >
            {interpolateNodes(tChat("typing.one", { name: nameToken(0) }), [
              <PreviewName key="typing" person={people.bob} />
            ])}
          </Typography>
        </Paper>

        <Paper
          surfaceRole={hasWallpaper ? "composer" : undefined}
          variant={surfaceVariant}
          p={1.75}
          elevation={hasWallpaper ? 0 : composerElevation}
          borderTopLeftRadius={0}
          borderTopRightRadius={0}
          borderBottomLeftRadius={6}
          borderBottomRightRadius={6}
          display="block"
          mb={0}
        >
          <div
            css={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              background: "transparent",
              color: theme.typography.colors.primary,
              border: "none",
              borderRadius: 8
            }}
          >
            <Stack alignItems="center" justifyContent="center" mr={2.5}>
              <IconButton variant="plain" shape="rounded">
                <PlusIcon />
              </IconButton>
            </Stack>
            <div
              css={{
                position: "relative",
                flex: 1,
                minWidth: 0,
                padding: "0.25em"
              }}
            >
              <Typography
                lineHeight={1}
                textColor="muted"
                overflow="hidden"
                textOverflow="ellipsis"
                whiteSpace="nowrap"
                css={{ userSelect: "none", opacity: 0.75 }}
              >
                {tChat("composer.placeholder.channel", {
                  channel: channelName
                })}
              </Typography>
            </div>
            <Stack
              spacing={0.75}
              alignItems="center"
              css={{ alignSelf: "center" }}
            >
              <IconButton variant="plain">
                <StickerIcon weight="fill" size={24} />
              </IconButton>
              <IconButton variant="plain">
                <GifIcon weight="fill" size={24} />
              </IconButton>
              <IconButton variant="plain">
                <SmileyIcon weight="fill" size={24} />
              </IconButton>
            </Stack>
          </div>
        </Paper>
      </Stack>
    </Paper>
  );
};
