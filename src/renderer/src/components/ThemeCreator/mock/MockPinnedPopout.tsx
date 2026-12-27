import { nameClipCss } from "@components/User/UserDisplayName";
import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import { PINNED_PANEL_WIDTH_PX } from "@components/Channel/ChannelPinnedPopover";
import { useAppStore } from "@hooks/useStores";
import { getMessageAuthorColor } from "@mutualzz/client";
import type { ColorLike } from "@mutualzz/ui-core";
import { IconSlot, Paper, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { PushPinIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { PreviewAvatar, PreviewName } from "./MockParts";
import type { PreviewPerson } from "./usePreviewData";

interface Props {
  person: PreviewPerson;
}

const singleLine = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap"
} as const;

export const MockPinnedPopout = observer(({ person }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const nameColor = getMessageAuthorColor({
    showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
    primaryTextColor: String(theme.typography.colors.primary || "#dbdee1"),
    roleColor: person.roleColor,
    accentColor: person.accentColor
  }) as ColorLike;
  const username = person.user?.username;
  const showUsername =
    !!username && person.name.toLowerCase() !== username.toLowerCase();
  const pinnedAt = dayjs().hour(12).minute(30).format("M/D/YYYY h:mm A");

  return (
    <Paper
      color="primary"
      textColor="primary"
      variant="elevation"
      elevation={8}
      surfaceRole="popout"
      direction="column"
      position="absolute"
      top="100%"
      left="50%"
      mt={2.5}
      p={0}
      width={PINNED_PANEL_WIDTH_PX}
      maxWidth={PINNED_PANEL_WIDTH_PX}
      borderRadius={4}
      overflow="hidden"
      zIndex={10}
      css={{
        transform: "translateX(-50%)",
        fontSize: 14,
        whiteSpace: "normal",
        overflowWrap: "anywhere",
        pointerEvents: "none"
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.75}
        px={2}
        py={1.75}
        flexShrink={0}
        css={{ borderBottom: "1px solid rgba(255, 255, 255, 0.06)" }}
      >
        <IconSlot size={18}>
          <PushPinIcon weight="fill" />
        </IconSlot>
        <Typography level="label-sm" weight="bold">
          {tChat("header.pins")}
        </Typography>
      </Stack>

      <Stack direction="column" pb={0.5}>
        <Stack
          direction="column"
          position="relative"
          minWidth={0}
          overflow="hidden"
          css={{
            padding: `${theme.spacing(3)} ${theme.spacing(4)}`,
            gap: theme.spacing(2)
          }}
        >
          <Stack
            direction="row"
            spacing={1.25}
            alignItems="flex-start"
            pr={6}
            minWidth={0}
          >
            <PreviewAvatar person={person} size={36} />

            <Stack
              direction="column"
              spacing={0.75}
              flex={1}
              minWidth={0}
              overflow="hidden"
              css={{ wordBreak: "break-word" }}
            >
              <Stack
                direction="row"
                alignItems="baseline"
                justifyContent="space-between"
                spacing={1}
              >
                <Stack
                  direction="row"
                  alignItems="baseline"
                  spacing={0.5}
                  minWidth={0}
                  flex={1}
                >
                  <Typography
                    level="label-sm"
                    weight="bold"
                    textColor={nameColor}
                    css={{ ...singleLine, ...nameClipCss }}
                  >
                    <PreviewName
                      person={person}
                      fallbackColor={String(nameColor)}
                    />
                  </Typography>
                  {showUsername && (
                    <Typography
                      level="body-xs"
                      textColor="muted"
                      css={{ ...singleLine, flexShrink: 1 }}
                    >
                      ({username})
                    </Typography>
                  )}
                </Stack>

                <Typography level="body-xs" textColor="muted" flexShrink={0}>
                  {pinnedAt}
                </Typography>
              </Stack>

              <MarkdownRenderer value={t("themeCreator.mock.messages.first")} />
            </Stack>
          </Stack>
        </Stack>
      </Stack>
    </Paper>
  );
});
