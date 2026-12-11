import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import { Avatar, Link, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import type { OverlayAction, OverlayLabels, OverlayToast } from "./types";

export function OverlayToastCard({
  toast,
  labels,
  onAction
}: {
  toast: OverlayToast;
  labels: OverlayLabels | null;
  onAction: (action: OverlayAction) => void;
}) {
  const { theme } = useTheme();

  return (
    <Stack
      direction="row"
      spacing={1.25}
      alignItems="flex-start"
      p={3.5}
      css={{
        minHeight: 64,
        borderRadius: 12,
        background: String(dynamicElevation(theme.colors.surface, 1)),
        border: `1px solid ${formatColor(theme.colors.neutral, {
          lighten: 35,
          format: "hexa"
        })}`,
        boxShadow: `0 10px 30px ${formatColor(theme.colors.primary, {
          darken: 70,
          format: "hexa"
        })}`,
        color: theme.typography.colors.primary,
        overflow: "hidden"
      }}
    >
      <Avatar
        src={toast.avatarUrl ?? undefined}
        size={48}
        css={{ flexShrink: 0 }}
      />
      <Stack direction="column" spacing={0.75} flex={1} minWidth={0}>
        <Typography
          level="label-sm"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          {toast.authorName}
        </Typography>
        <Typography
          level="body-sm"
          mt={1.5}
          css={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
        >
          {toast.body}
        </Typography>
        {labels && toast.messageId && (
          <Stack direction="row" mt={2}>
            <Link
              textColor="accent"
              underline="always"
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
    </Stack>
  );
}
