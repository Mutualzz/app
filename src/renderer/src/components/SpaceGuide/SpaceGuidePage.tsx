import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { SpacePageShell } from "@components/Channel/SpacePageShell";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceRulesModal } from "@components/SpaceRules/SpaceRulesModal";
import { useModal } from "@contexts/Modal.context";
import {
  type APISpaceGuide,
  type APISpaceGuideResource
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  CaretRightIcon,
  CheckCircleIcon,
  CircleIcon,
  ScrollIcon,
  SignpostIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { GuideWelcomeCard } from "./GuideWelcomeCard";
import { guideRulesTodo, spaceGuideProgress } from "./spaceGuide.utils";

const BANNER_HEIGHT = 200;
const ICON_SIZE = 80;

interface Props {
  space: Space;
  guide: APISpaceGuide;
}

const SectionTitle = ({
  title,
  trailing
}: {
  title: string;
  trailing?: ReactNode;
}) => (
  <Stack direction="row" alignItems="center" spacing={2}>
    <Typography level="body-md" fontWeight="bold" flex={1}>
      {title}
    </Typography>
    {trailing}
  </Stack>
);

const TodoRow = observer(
  ({
    space,
    channelId,
    leading,
    title,
    done,
    onOpen
  }: {
    space: Space;
    channelId?: string;
    leading?: ReactNode;
    title: string;
    done: boolean;
    onOpen: () => void;
  }) => {
    const { theme } = useTheme();
    const channel = channelId
      ? space.channels.find((item) => item.id === channelId)
      : undefined;

    return (
      <button
        type="button"
        onClick={onOpen}
        css={{
          display: "flex",
          alignItems: "center",
          gap: theme.spacing(3),
          width: "100%",
          padding: `${theme.spacing(3)} ${theme.spacing(4)}`,
          borderRadius: 8,
          border: "none",
          background: formatColor(theme.colors.neutral, {
            alpha: 6,
            format: "hexa"
          }),
          color: theme.typography.colors.primary,
          font: "inherit",
          textAlign: "left",
          cursor: "pointer",
          transition: "background 120ms ease",
          "&:hover": {
            background: formatColor(theme.colors.neutral, {
              alpha: 12,
              format: "hexa"
            })
          }
        }}
      >
        <Typography
          display="flex"
          variant="plain"
          color={done ? "success" : "neutral"}
        >
          {done ? (
            <CheckCircleIcon size={24} weight="fill" />
          ) : (
            <CircleIcon size={24} />
          )}
        </Typography>
        {leading}
        <Stack direction="column" spacing={0.25} flex={1} minWidth={0}>
          <Typography
            level="body-md"
            fontWeight={600}
            textDecoration={done ? "line-through" : undefined}
            textColor={done ? "muted" : undefined}
          >
            {title}
          </Typography>
          {channel && (
            <Stack direction="row" alignItems="center" spacing={1}>
              <ChannelEntityIcon channel={channel} size={14} />
              <Typography level="body-xs" textColor="muted">
                <ChannelName name={channel.name} spaceId={space.id} />
              </Typography>
            </Stack>
          )}
        </Stack>
        <CaretRightIcon weight="bold" />
      </button>
    );
  }
);

const ResourceCard = observer(
  ({
    space,
    resource,
    onOpen
  }: {
    space: Space;
    resource: APISpaceGuideResource;
    onOpen: () => void;
  }) => {
    const { theme } = useTheme();
    const channel = space.channels.find(
      (item) => item.id === resource.channelId
    );

    return (
      <button
        type="button"
        onClick={onOpen}
        css={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          padding: 0,
          overflow: "hidden",
          borderRadius: 10,
          border: `1px solid ${formatColor(theme.colors.neutral, { alpha: 10, format: "hexa" })}`,
          background: formatColor(theme.colors.neutral, {
            alpha: 6,
            format: "hexa"
          }),
          color: theme.typography.colors.primary,
          font: "inherit",
          textAlign: "left",
          cursor: "pointer",
          transition: "background 120ms ease",
          "&:hover": {
            background: formatColor(theme.colors.neutral, {
              alpha: 12,
              format: "hexa"
            })
          }
        }}
      >
        <Box
          width="100%"
          css={{
            aspectRatio: "16 / 9",
            background:
              space.bannerColor ??
              formatColor(theme.colors.primary, { alpha: 25, format: "hexa" })
          }}
        >
          {resource.image ? (
            <img
              src={space.guideResourceUrl(resource.image)}
              alt=""
              draggable={false}
              css={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block"
              }}
            />
          ) : (
            channel && (
              <Stack
                width="100%"
                height="100%"
                alignItems="center"
                justifyContent="center"
                css={{ opacity: 0.6 }}
              >
                <ChannelEntityIcon channel={channel} size={40} />
              </Stack>
            )
          )}
        </Box>
        <Stack direction="column" spacing={0.5} p={3}>
          <Typography level="body-md" fontWeight={600}>
            {resource.title}
          </Typography>
          {resource.description && (
            <Typography
              level="body-sm"
              textColor="muted"
              css={{
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden"
              }}
            >
              {resource.description}
            </Typography>
          )}
        </Stack>
      </button>
    );
  }
);

export const SpaceGuidePage = observer(({ space, guide }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const navigate = useNavigate();
  const { openModal } = useModal();
  const completed = new Set(guide.completedTodoIds);
  const rulesTodo = guideRulesTodo(space);
  const progress = spaceGuideProgress(guide, rulesTodo);
  const bannerUrl = space.guideBannerUrl ?? space.bannerUrl;

  const openChannel = (channelId: string) =>
    navigate({
      to: "/spaces/$spaceId/$channelId",
      params: { spaceId: space.id, channelId }
    });

  return (
    <SpacePageShell
      icon={<SignpostIcon weight="bold" />}
      title={t("guide.title")}
    >
      <Stack
        direction="column"
        width="100%"
        maxWidth="60rem"
        mx="auto"
        px={5}
        py={5}
        spacing={6}
      >
        <Stack direction="column">
          <Box
            position="relative"
            height={BANNER_HEIGHT}
            borderRadius={12}
            overflow="hidden"
            css={{
              background:
                space.bannerColor ??
                formatColor(theme.colors.primary, {
                  alpha: 35,
                  format: "hexa"
                })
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
          <Stack
            direction="row"
            alignItems="flex-end"
            spacing={3}
            px={4}
            position="relative"
            css={{ marginTop: -ICON_SIZE / 2 }}
          >
            <Box
              borderRadius={20}
              p={1}
              css={{ background: theme.colors.surface, lineHeight: 0 }}
            >
              <SpaceIcon space={space} size={ICON_SIZE} />
            </Box>
            <Stack direction="column" pb={1} minWidth={0}>
              <Typography
                level="h4"
                fontWeight="bold"
                whiteSpace="nowrap"
                overflow="hidden"
                textOverflow="ellipsis"
              >
                {space.name}
              </Typography>
            </Stack>
          </Stack>
        </Stack>

        <GuideWelcomeCard
          space={space}
          authorId={guide.welcomeAuthorId}
          message={guide.welcomeMessage}
        />

        {progress.total > 0 && (
          <Stack direction="column" spacing={2.5}>
            <SectionTitle
              title={t("guide.todosTitle")}
              trailing={
                <Typography level="body-sm" textColor="muted">
                  {t("guide.progress", {
                    done: progress.done,
                    total: progress.total
                  })}
                </Typography>
              }
            />
            <Stack direction="column" spacing={1.5}>
              {rulesTodo && (
                <TodoRow
                  space={space}
                  leading={
                    <Typography display="flex" variant="plain" color="primary">
                      <ScrollIcon size={24} />
                    </Typography>
                  }
                  title={t("guide.rulesTodo")}
                  done={rulesTodo.done}
                  onOpen={() =>
                    openModal("space-rules", <SpaceRulesModal space={space} />)
                  }
                />
              )}
              {guide.todos.map((todo) => (
                <TodoRow
                  key={todo.id}
                  space={space}
                  channelId={todo.channelId}
                  leading={
                    (todo.emojiId || todo.emojiUnicode) && (
                      <ForumTagEmoji
                        emojiId={todo.emojiId}
                        emojiName={todo.emojiUnicode}
                        size={24}
                      />
                    )
                  }
                  title={todo.title}
                  done={completed.has(todo.id)}
                  onOpen={() => openChannel(todo.channelId)}
                />
              ))}
            </Stack>
          </Stack>
        )}

        {guide.resources.length > 0 && (
          <Stack direction="column" spacing={2.5}>
            <SectionTitle title={t("guide.resourcesTitle")} />
            <div
              css={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                gap: theme.spacing(3)
              }}
            >
              {guide.resources.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  space={space}
                  resource={resource}
                  onOpen={() => openChannel(resource.channelId)}
                />
              ))}
            </div>
          </Stack>
        )}
      </Stack>
    </SpacePageShell>
  );
});
