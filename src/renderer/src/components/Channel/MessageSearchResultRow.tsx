import { missingAuthorKey } from "@utils/missingAuthor";
import {
  getSearchAuthorColor,
  getSearchDisplayName
} from "@components/Channel/messageSearch.utils";
import { BlockedMessagesNotice } from "@components/Message/BlockedMessagesNotice";
import { MessagePreviewContent } from "@components/Message/MessagePreviewContent";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import type { APIMessage } from "@mutualzz/types";
import { IconSlot, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { formatColor, styled } from "@mutualzz/ui-core";
import type { Space } from "@stores/objects/Space";
import { DeviceMobileIcon, ArrowBendUpLeftIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const ResultCard = styled(Paper)(({ theme }) => ({
  cursor: "pointer",
  borderRadius: 8,
  padding: `${theme.spacing(3)} ${theme.spacing(3.5)}`,
  gap: theme.spacing(3),
  flexDirection: "row",
  alignItems: "flex-start",
  boxSizing: "border-box",
  minWidth: 0,
  overflow: "hidden",

  "&:hover .search-jump-hint": {
    opacity: 1
  },

  "& img, & video, & iframe": {
    maxWidth: "100%"
  }
}));

const JumpHint = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  alignItems: "center",
  gap: theme.spacing(1),
  opacity: 0.45,
  color: theme.typography.colors.muted,
  pointerEvents: "none",
  transition: "opacity 120ms ease",
  flexShrink: 0
}));

function formatMessageTime(date: Date) {
  const parsed = dayjs(date);
  if (parsed.isSame(dayjs(), "day")) {
    return parsed.format("h:mm A");
  }
  if (parsed.isSame(dayjs().subtract(1, "day"), "day")) {
    return `Yesterday ${parsed.format("h:mm A")}`;
  }
  return parsed.format("M/D/YYYY h:mm A");
}

interface RowProps {
  message: APIMessage;
  space?: Space | null;
  onClick: () => void;
}

export const MessageSearchResultRow = observer(
  ({ message, space, onClick }: RowProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const [isRevealed, setIsRevealed] = useState(false);
    const author = message.author;
    const presence = author ? app.presence.get(author.id) : undefined;
    const isMobile = presence?.device === "mobile";

    const primaryTextColor = theme.typography.colors.primary || "#dbdee1";

    if (!isRevealed && app.relationships.hasBlocked(message.authorId))
      return (
        <ResultCard
          variant="elevation"
          elevation={1}
          surfaceRole="card"
          css={{ cursor: "default" }}
        >
          <BlockedMessagesNotice onToggle={() => setIsRevealed(true)} />
        </ResultCard>
      );

    return (
      <ResultCard
        variant="elevation"
        elevation={1}
        surfaceRole="card"
        onClick={onClick}
        aria-label={t("pins.jump")}
      >
        <UserAvatar user={author ?? undefined} size="sm" badge={false} />
        <Stack direction="column" spacing={0.4} flex={1} minWidth={0}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.5}
              minWidth={0}
            >
              <Typography
                level="label-sm"
                weight="bold"
                textColor={
                  author
                    ? getSearchAuthorColor(app, author, space, {
                        showRoleColors:
                          app.settings?.showRoleColorsInMessages ?? false,
                        primaryTextColor
                      })
                    : "inherit"
                }
                css={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
              >
                {author
                  ? getSearchDisplayName({ app, space, author })
                  : t(missingAuthorKey(message))}
              </Typography>
              {isMobile ? (
                <IconSlot size={12} css={{ color: "#faa81a", flexShrink: 0 }}>
                  <DeviceMobileIcon weight="fill" />
                </IconSlot>
              ) : null}
            </Stack>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.75}
              flexShrink={0}
            >
              <Typography level="body-xs" textColor="muted">
                {formatMessageTime(new Date(message.createdAt))}
              </Typography>
              <JumpHint
                className="search-jump-hint"
                direction="row"
                alignItems="center"
                spacing={0.25}
              >
                <IconSlot size={13}>
                  <ArrowBendUpLeftIcon weight="bold" />
                </IconSlot>
                <Typography
                  level="body-xs"
                  weight={600}
                  css={{ color: "inherit" }}
                >
                  {t("pins.jump")}
                </Typography>
              </JumpHint>
            </Stack>
          </Stack>

          <MessagePreviewContent message={message} preview />
        </Stack>
      </ResultCard>
    );
  }
);

export const SearchChannelGroupHeader = styled(Stack)(({ theme }) => ({
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  gap: theme.spacing(2),
  padding: `${theme.spacing(1.5)} ${theme.spacing(2.5)}`,
  borderRadius: 6,
  backgroundColor: "rgba(255, 255, 255, 0.04)",
  border: `1px solid ${formatColor(theme.colors.neutral, { alpha: 8, format: "hexa" })}`
}));

export const SearchResultsList = styled(Stack)(({ theme }) => ({
  flex: "1 1 auto",
  minHeight: 0,
  overflowY: "auto",
  overflowX: "hidden",
  padding: `${theme.spacing(2)} ${theme.spacing(3.5)} ${theme.spacing(4)}`,
  gap: theme.spacing(2.5)
}));

export const SearchResultsHeaderBar = styled(Stack)(({ theme }) => ({
  flexShrink: 0,
  padding: `${theme.spacing(3.5)} ${theme.spacing(3)} ${theme.spacing(2.5)}`,
  borderBottom: "1px solid rgba(255, 255, 255, 0.06)"
}));
