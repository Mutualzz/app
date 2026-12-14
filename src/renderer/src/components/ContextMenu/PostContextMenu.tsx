import { ContextItem } from "@components/ContextItem";
import { ContextMenu } from "@components/ContextMenu";
import { ContextSubmenu } from "@components/ContextSubmenu";
import { usePostActions } from "@components/Post/usePostActions";
import { generateMenuIDs, useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import { Divider } from "@mutualzz/ui-web";
import {
  ArrowRightIcon,
  CopyIcon,
  FlagIcon,
  LinkIcon,
  TrashIcon,
  WarningCircleIcon
} from "@phosphor-icons/react";
import type { Post } from "@stores/objects/Post";
import { observer } from "mobx-react-lite";
import { Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export const PostContextMenu = observer(({ post }: { post: Post }) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const { clearMenu } = useMenu();
  const {
    canDelete,
    canReport,
    canCopyContent,
    canToggleNsfw,
    isNsfw,
    toggleNsfw,
    copyLink,
    copyContent,
    confirmDelete,
    report
  } = usePostActions(post);

  const runAndClose = (action: () => void | Promise<void>) => {
    void action();
    clearMenu();
  };

  const copyGroup = (
    <ContextSubmenu arrow={<ArrowRightIcon />} label={t("actions.copy")}>
      {canCopyContent && (
        <ContextItem
          endDecorator={<CopyIcon weight="fill" />}
          onClick={() => runAndClose(copyContent)}
        >
          {t("actions.copyText")}
        </ContextItem>
      )}

      <ContextItem
        endDecorator={<LinkIcon weight="fill" />}
        onClick={() => runAndClose(copyLink)}
      >
        {t("contextMenu.copyLink")}
      </ContextItem>
    </ContextSubmenu>
  );

  const nsfwGroup = canToggleNsfw && (
    <ContextItem
      endDecorator={<WarningCircleIcon weight="fill" />}
      onClick={() => runAndClose(toggleNsfw)}
    >
      {isNsfw ? t("feed.actions.unmarkNsfw") : t("feed.actions.markNsfw")}
    </ContextItem>
  );

  const dangerGroup = (canReport || canDelete) && (
    <>
      {canReport && (
        <ContextItem
          color="danger"
          endDecorator={<FlagIcon weight="fill" />}
          onClick={() => runAndClose(report)}
        >
          {t("feed.actions.reportPost")}
        </ContextItem>
      )}

      {canDelete && (
        <ContextItem
          color="danger"
          endDecorator={<TrashIcon weight="fill" />}
          onClick={({ event }) => {
            confirmDelete(event);
            clearMenu();
          }}
        >
          {t("feed.actions.deletePost")}
        </ContextItem>
      )}
    </>
  );

  const menuGroups: ReactNode[] = [copyGroup, nsfwGroup, dangerGroup].filter(
    Boolean
  );

  return (
    <ContextMenu
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      id={generateMenuIDs.post(post.id)}
      key={post.id}
    >
      {menuGroups.map((group, index) => (
        <Fragment key={index}>
          {index > 0 && <Divider css={{ opacity: 0.5 }} />}
          {group}
        </Fragment>
      ))}
    </ContextMenu>
  );
});
