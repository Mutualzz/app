import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { usePostActions } from "@components/Post/usePostActions";
import { useAppStore } from "@hooks/useStores";
import { useTheme } from "@mutualzz/ui-web";
import { FlagIcon, LinkIcon, TrashIcon } from "@phosphor-icons/react";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const POST_TOOLBAR_CLASS = "post-toolbar";

export const PostToolbar = observer(({ post }: { post: Post }) => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t } = useTranslation("chat");
  const { canDelete, canReport, copyLink, confirmDelete, report } =
    usePostActions(post);

  return (
    <Paper
      className={POST_TOOLBAR_CLASS}
      direction="row"
      spacing={0.25}
      alignItems="center"
      p={0.5}
      borderRadius={8}
      elevation={app.settings?.preferEmbossed ? 4 : 2}
      css={{
        flexShrink: 0,
        opacity: 0,
        pointerEvents: "none",
        transition: "opacity 0.15s ease",
        backgroundColor: theme.colors.surface
      }}
    >
      <Tooltip content={t("contextMenu.copyLink")}>
        <IconButton
          variant="plain"
          size="sm"
          aria-label={t("contextMenu.copyLink")}
          onClick={() => void copyLink()}
        >
          <LinkIcon size={14} />
        </IconButton>
      </Tooltip>

      {canDelete && (
        <Tooltip content={t("feed.actions.deletePost")}>
          <IconButton
            variant="plain"
            size="sm"
            color="danger"
            aria-label={t("feed.actions.deletePost")}
            onClick={(event) => confirmDelete(event)}
          >
            <TrashIcon size={14} />
          </IconButton>
        </Tooltip>
      )}

      {canReport && (
        <Tooltip content={t("feed.actions.reportPost")}>
          <IconButton
            variant="plain"
            size="sm"
            color="danger"
            aria-label={t("feed.actions.reportPost")}
            onClick={report}
          >
            <FlagIcon size={14} />
          </IconButton>
        </Tooltip>
      )}
    </Paper>
  );
});

export const postToolbarHoverCss = {
  [`&:hover .${POST_TOOLBAR_CLASS}, &:focus-within .${POST_TOOLBAR_CLASS}`]: {
    opacity: 1,
    pointerEvents: "auto" as const
  }
};
