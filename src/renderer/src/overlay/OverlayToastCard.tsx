import { keyframes } from "@emotion/react";
import { Avatar, Link, Paper, Stack, Typography } from "@mutualzz/ui-web";
import type { OverlayAction, OverlayLabels, OverlayToast } from "./types";

export const TOAST_EXIT_MS = 250;
const TOAST_ENTER_MS = 250;
const BODY_LINE_CLAMP = 3;
const AVATAR_SIZE = 40;

const slideIn = keyframes`
  from { opacity: 0; transform: translateY(-8px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

const fadeOut = keyframes`
  from { opacity: 1; transform: translateY(0) scale(1); }
  to { opacity: 0; transform: translateY(-8px) scale(0.98); }
`;

export function OverlayToastCard({
  toast,
  leaving,
  labels,
  onAction
}: {
  toast: OverlayToast;
  leaving: boolean;
  labels: OverlayLabels | null;
  onAction: (action: OverlayAction) => void;
}) {
  return (
    <Paper
      variant="outlined"
      elevation={2}
      borderRadius={12}
      p={2}
      direction="row"
      alignItems="flex-start"
      spacing={1.75}
      css={{
        animation: leaving
          ? `${fadeOut} ${TOAST_EXIT_MS}ms ease forwards`
          : `${slideIn} ${TOAST_ENTER_MS}ms ease`
      }}
    >
      <Avatar
        src={toast.avatarUrl ?? undefined}
        size={AVATAR_SIZE}
        css={{ flexShrink: 0 }}
      />
      <Stack direction="column" spacing={0.5} flex={1} minWidth={0}>
        <Stack direction="row" alignItems="baseline" spacing={1} minWidth={0}>
          <Typography
            level="label-sm"
            fontWeight="bold"
            flexShrink={0}
            maxWidth="60%"
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
          >
            {toast.authorName}
          </Typography>
          {toast.location && (
            <Typography
              level="label-xs"
              textColor="muted"
              minWidth={0}
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {toast.location}
            </Typography>
          )}
        </Stack>
        <Typography
          level="body-sm"
          css={{
            display: "-webkit-box",
            WebkitLineClamp: BODY_LINE_CLAMP,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            wordBreak: "break-word"
          }}
        >
          {toast.body}
        </Typography>
        {labels && toast.messageId && (
          <Stack direction="row" mt={0.5}>
            <Link
              level="body-xs"
              textColor="accent"
              underline="hover"
              onClick={() =>
                toast.messageId &&
                onAction({
                  type: "openMessage",
                  channelId: toast.channelId,
                  messageId: toast.messageId
                })
              }
            >
              {labels.openChannel}
            </Link>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
