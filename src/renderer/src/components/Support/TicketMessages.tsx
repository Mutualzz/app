import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import {
  type APISupportMessage,
  type APISupportUser,
  CDNRoutes,
  ImageFormat
} from "@mutualzz/types";
import { Avatar, Stack, Typography } from "@mutualzz/ui-web";
import { LifebuoyIcon } from "@phosphor-icons/react";
import { REST } from "@stores/REST.store";
import dayjs from "dayjs";
import { useLayoutEffect, useRef } from "react";

interface Props {
  messages: APISupportMessage[];
  viewer: "user" | "staff";
  getAuthorName: (message: APISupportMessage) => string;
}

const GROUP_WINDOW_MINUTES = 5;
const AVATAR_SIZE = 34;

const buildAvatarUrl = (author: APISupportUser) =>
  author.avatar
    ? REST.makeCDNUrl(
        CDNRoutes.userAvatar(author.id, author.avatar, ImageFormat.WebP, 128)
      )
    : undefined;

const isSameGroup = (
  message: APISupportMessage,
  previous?: APISupportMessage
) =>
  !!previous &&
  previous.isStaff === message.isStaff &&
  previous.author.id === message.author.id &&
  dayjs(message.createdAt).diff(previous.createdAt, "minute") <
    GROUP_WINDOW_MINUTES;

const SupportAvatar = () => (
  <span
    aria-hidden
    css={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: AVATAR_SIZE,
      height: AVATAR_SIZE,
      borderRadius: "50%",
      fontSize: 19,
      color: themeColorVar("primary"),
      backgroundColor: mixTransparent(themeColorVar("primary"), 22)
    }}
  >
    <LifebuoyIcon weight="fill" />
  </span>
);

export const TicketMessages = ({ messages, viewer, getAuthorName }: Props) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const scrollArea = scrollRef.current;
    if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;
  }, [messages.length]);

  return (
    <Stack
      ref={scrollRef}
      direction="column"
      flex={1}
      minHeight={0}
      overflow="auto"
      py={4.5}
      px={5}
    >
      {messages.map((message, index) => {
        const grouped = isSameGroup(message, messages[index - 1]);
        const own = message.isStaff === (viewer === "staff");
        const supportIdentity = message.isStaff && viewer === "user";

        return (
          <div
            key={message.id}
            css={(theme) => ({
              display: "flex",
              flexDirection: own ? "row-reverse" : "row",
              alignItems: "flex-start",
              gap: theme.spacing(2.5),
              flexShrink: 0,
              marginTop:
                index === 0
                  ? 0
                  : grouped
                    ? theme.spacing(1)
                    : theme.spacing(4.5)
            })}
          >
            <div css={{ width: AVATAR_SIZE, flexShrink: 0 }}>
              {!grouped &&
                (supportIdentity ? (
                  <SupportAvatar />
                ) : (
                  <Avatar
                    size={AVATAR_SIZE}
                    variant="soft"
                    src={buildAvatarUrl(message.author)}
                    alt={message.author.globalName || message.author.username}
                  />
                ))}
            </div>
            <div
              css={(theme) => ({
                display: "flex",
                flexDirection: "column",
                alignItems: own ? "flex-end" : "flex-start",
                gap: theme.spacing(1),
                minWidth: 0,
                maxWidth: "min(560px, 80%)"
              })}
            >
              {!grouped && (
                <Typography level="body-xs" textColor="muted">
                  <b>{getAuthorName(message)}</b>
                  {" · "}
                  {dayjs(message.createdAt).format("MMM D, h:mm A")}
                </Typography>
              )}
              <div
                css={(theme) => ({
                  maxWidth: "100%",
                  padding: `${theme.spacing(2.25)} ${theme.spacing(3.25)}`,
                  borderRadius: 14,
                  backgroundColor: own
                    ? mixTransparent(themeColorVar("primary"), 20)
                    : mixTransparent(typographyColorVar("primary"), 8)
                })}
              >
                <Typography
                  level="body-md"
                  css={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                >
                  {message.body}
                </Typography>
              </div>
            </div>
          </div>
        );
      })}
    </Stack>
  );
};
