import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { Paper } from "@components/Paper";
import { SettingsTabs } from "@components/Settings/SettingsTabs";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { GuideWelcomeCard } from "@components/SpaceGuide/GuideWelcomeCard";
import { useAppStore } from "@hooks/useStores";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CheckCircleIcon, CircleIcon, ScrollIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { GuideDraft } from "./guideDraft";

export const GUIDE_PREVIEW_WIDTH = 280;
const PREVIEW_BANNER_HEIGHT = 72;
const PREVIEW_ICON_SIZE = 44;
const PREVIEW_HEIGHT = 480;

type PreviewView = "joiner" | "member";

interface Props {
  space: Space;
  draft: GuideDraft;
  bannerUrl: string | null;
}

const PreviewPlaceholder = ({ label }: { label: string }) => {
  const { theme } = useTheme();
  return (
    <Stack
      p={2.5}
      borderRadius={8}
      alignItems="center"
      justifyContent="center"
      css={{
        border: `1px dashed ${formatColor(theme.colors.neutral, { alpha: 25, format: "hexa" })}`
      }}
    >
      <Typography level="body-xs" textColor="muted" textAlign="center">
        {label}
      </Typography>
    </Stack>
  );
};

export const GuidePreview = observer(({ space, draft, bannerUrl }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const [view, setView] = useState<PreviewView>("joiner");
  const rowBackground = formatColor(theme.colors.neutral, {
    alpha: 8,
    format: "hexa"
  });

  return (
    <Stack direction="column" spacing={2} width={GUIDE_PREVIEW_WIDTH}>
      <Typography level="body-sm" textColor="muted" textAlign="center">
        {t("guide.settings.preview")}
      </Typography>
      <Paper
        elevation={app.settings?.preferEmbossed ? 3 : 1}
        borderRadius={16}
        direction="column"
        height={PREVIEW_HEIGHT}
        overflow="auto"
        css={{ scrollbarWidth: "thin" }}
      >
        <Box
          height={PREVIEW_BANNER_HEIGHT}
          flexShrink={0}
          css={{
            background:
              space.bannerColor ??
              formatColor(theme.colors.primary, { alpha: 35, format: "hexa" })
          }}
        >
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt=""
              draggable={false}
              css={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block"
              }}
            />
          )}
        </Box>
        <Stack direction="column" spacing={2.5} px={3} pb={3}>
          <Stack direction="column" spacing={1}>
            <Box
              borderRadius={12}
              p={0.5}
              alignSelf="flex-start"
              position="relative"
              css={{
                marginTop: -PREVIEW_ICON_SIZE / 2,
                background: theme.colors.surface,
                lineHeight: 0
              }}
            >
              <SpaceIcon space={space} size={PREVIEW_ICON_SIZE} />
            </Box>
            <Typography level="body-md" fontWeight="bold">
              {space.name}
            </Typography>
          </Stack>
          {draft.welcomeMessage.trim() ? (
            <GuideWelcomeCard
              space={space}
              authorId={draft.welcomeAuthorId}
              message={draft.welcomeMessage}
              compact
            />
          ) : (
            <PreviewPlaceholder
              label={t("guide.settings.previewWelcomeEmpty")}
            />
          )}
          <Stack direction="column" spacing={1}>
            <Typography level="body-sm" fontWeight="bold">
              {t("guide.getStarted")}
            </Typography>
            {space.rulesScreeningEnabled && (
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                p={1.5}
                borderRadius={8}
                css={{ background: rowBackground }}
              >
                <Typography display="flex" variant="plain" color="primary">
                  <ScrollIcon size={16} />
                </Typography>
                <Typography
                  level="body-xs"
                  fontWeight={600}
                  flex={1}
                  minWidth={0}
                  whiteSpace="nowrap"
                  overflow="hidden"
                  textOverflow="ellipsis"
                >
                  {t("guide.rulesTodo")}
                </Typography>
                <Typography
                  display="flex"
                  variant="plain"
                  color={view === "member" ? "success" : "neutral"}
                >
                  {view === "member" ? (
                    <CheckCircleIcon size={16} weight="fill" />
                  ) : (
                    <CircleIcon size={16} />
                  )}
                </Typography>
              </Stack>
            )}
            {draft.todos.length === 0 && (
              <PreviewPlaceholder
                label={t("guide.settings.previewTodosEmpty")}
              />
            )}
            {draft.todos.map((todo) => {
              const channel = space.channels.find(
                (item) => item.id === todo.channelId
              );
              return (
                <Stack
                  key={todo.key}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                  p={1.5}
                  borderRadius={8}
                  css={{ background: rowBackground }}
                >
                  {(todo.emojiId || todo.emojiUnicode) && (
                    <ForumTagEmoji
                      emojiId={todo.emojiId}
                      emojiName={todo.emojiUnicode}
                      size={16}
                    />
                  )}
                  <Stack direction="column" flex={1} minWidth={0}>
                    <Typography
                      level="body-xs"
                      fontWeight={600}
                      whiteSpace="nowrap"
                      overflow="hidden"
                      textOverflow="ellipsis"
                    >
                      {todo.title}
                    </Typography>
                    {channel && (
                      <Typography level="body-xs" textColor="muted">
                        {t("guide.settings.inChannel")}{" "}
                        <ChannelName
                          prefix="#"
                          name={channel.name}
                          spaceId={space.id}
                        />
                      </Typography>
                    )}
                  </Stack>
                  <Typography
                    display="flex"
                    variant="plain"
                    color={view === "member" ? "success" : "neutral"}
                  >
                    {view === "member" ? (
                      <CheckCircleIcon size={16} weight="fill" />
                    ) : (
                      <CircleIcon size={16} />
                    )}
                  </Typography>
                </Stack>
              );
            })}
          </Stack>
          <Stack direction="column" spacing={1}>
            <Typography level="body-sm" fontWeight="bold">
              {t("guide.resourcesTitle")}
            </Typography>
            {draft.resources.length === 0 && (
              <PreviewPlaceholder
                label={t("guide.settings.previewResourcesEmpty")}
              />
            )}
            {draft.resources.map((resource) => {
              const channel = space.channels.find(
                (item) => item.id === resource.channelId
              );
              return (
                <Stack
                  key={resource.key}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                  p={1.5}
                  borderRadius={8}
                  css={{ background: rowBackground }}
                >
                  {channel && <ChannelEntityIcon channel={channel} size={14} />}
                  <Typography
                    level="body-xs"
                    fontWeight={600}
                    whiteSpace="nowrap"
                    overflow="hidden"
                    textOverflow="ellipsis"
                  >
                    {resource.title}
                  </Typography>
                </Stack>
              );
            })}
          </Stack>
        </Stack>
      </Paper>
      <Stack direction="row" justifyContent="center">
        <SettingsTabs<PreviewView>
          label={t("guide.settings.preview")}
          tabs={[
            { id: "joiner", label: t("guide.settings.previewJoiner") },
            { id: "member", label: t("guide.settings.previewMember") }
          ]}
          current={view}
          onChange={setView}
        />
      </Stack>
    </Stack>
  );
});
