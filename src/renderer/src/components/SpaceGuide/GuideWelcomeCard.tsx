import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { SPACE_GUIDE_WELCOME_MENTION } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CrownSimpleIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { Fragment, type ReactNode } from "react";

interface Props {
  space: Space;
  authorId: string | null;
  message: string;
  compact?: boolean;
  trailing?: ReactNode;
}

export const GuideWelcomeCard = observer(
  ({ space, authorId, message, compact = false, trailing }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const author = authorId ? space.members.get(authorId) : null;
    const viewerName =
      space.members.me?.displayName ?? app.account?.displayName ?? "";
    const parts = message.split(SPACE_GUIDE_WELCOME_MENTION);
    const textLevel = compact ? "body-xs" : "body-md";

    return (
      <Paper
        variant="outlined"
        borderRadius={compact ? 8 : 12}
        p={compact ? 2.5 : 4}
        direction="row"
        alignItems="flex-start"
        spacing={2}
        surfaceRole={theme.backgroundImageUrl ? "card" : undefined}
      >
        <Stack
          direction="column"
          spacing={compact ? 1 : 2}
          flex={1}
          minWidth={0}
        >
          {author && (
            <Stack
              direction="row"
              alignItems="center"
              spacing={compact ? 1 : 2}
            >
              <UserAvatar
                user={author.user}
                member={author}
                size={compact ? 20 : "sm"}
              />
              <Typography
                level={compact ? "body-xs" : "body-sm"}
                fontWeight="bold"
              >
                {author.displayName}
              </Typography>
              {author.userId === space.ownerId && (
                <Typography display="flex" variant="plain" color="warning">
                  <CrownSimpleIcon size={compact ? 10 : 14} weight="fill" />
                </Typography>
              )}
            </Stack>
          )}
          <Typography level={textLevel} whiteSpace="pre-wrap">
            {parts.map((part, index) => (
              <Fragment key={index}>
                {index > 0 && (
                  <Typography
                    as="span"
                    level={textLevel}
                    fontWeight={600}
                    px={0.5}
                    borderRadius={4}
                    css={{
                      color: theme.colors.primary,
                      background: formatColor(theme.colors.primary, {
                        alpha: 18,
                        format: "hexa"
                      })
                    }}
                  >
                    @{viewerName}
                  </Typography>
                )}
                {part}
              </Fragment>
            ))}
          </Typography>
        </Stack>
        {trailing}
      </Paper>
    );
  }
);
