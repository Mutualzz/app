import { ContextMenu } from "@components/ContextMenu";
import { ContextItem } from "@components/ContextItem";
import { ContextSubmenu } from "@components/ContextSubmenu";
import { ReportContentModal } from "@components/Modals/ReportContentModal";
import { generateMenuIDs, useMenu } from "@contexts/ContextMenu.context";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import { Divider } from "@mutualzz/ui-web";
import type { Post } from "@stores/objects/Post";
import type { PostComment } from "@stores/objects/PostComment";
import { getCommentPlainText } from "@utils/postComments";
import { isElectron } from "@utils/index";
import {
  ArrowBendUpLeftIcon,
  ArrowRightIcon,
  CopyIcon,
  FlagIcon,
  TrashIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { Fragment, type ReactNode } from "react";

interface Props {
  post: Post;
  comment: PostComment;
  onReply: (comment: PostComment) => void;
}

export const CommentContextMenu = observer(
  ({ post, comment, onReply }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const { clearMenu } = useMenu();
    const { openModal } = useModal();
    const confirmDelete = useConfirmDelete();

    const canDelete =
      comment.authorId === app.account?.id || post.authorId === app.account?.id;
    const canReport = comment.authorId !== app.account?.id;
    const plainText = getCommentPlainText(comment);

    const copyText = () => {
      if (!plainText) return;
      if (isElectron) window.api.clipboard.write(plainText);
      else navigator.clipboard.writeText(plainText);
    };

    const actionGroup = (
      <ContextItem
        endDecorator={<ArrowBendUpLeftIcon weight="fill" />}
        onClick={() => {
          onReply(comment);
          clearMenu();
        }}
      >
        {t("feed.comments.reply")}
      </ContextItem>
    );

    const copyGroup = plainText && (
      <ContextSubmenu
        label={t("actions.copy")}
        arrow={<ArrowRightIcon weight="fill" />}
      >
        <ContextItem
          endDecorator={<CopyIcon weight="fill" />}
          onClick={() => {
            copyText();
            clearMenu();
          }}
        >
          {t("actions.copyText")}
        </ContextItem>
      </ContextSubmenu>
    );

    const dangerGroup = (canReport || canDelete) && (
      <>
        {canReport && (
          <ContextItem
            color="danger"
            onClick={() => {
              openModal(
                `report-comment-${comment.id}`,
                <ReportContentModal
                  targetType="comment"
                  targetId={comment.id}
                  contentLabel={t("feed.report.thisComment")}
                  modalId={`report-comment-${comment.id}`}
                />
              );
              clearMenu();
            }}
            endDecorator={<FlagIcon weight="fill" />}
          >
            {t("feed.actions.reportComment")}
          </ContextItem>
        )}

        {canDelete && (
          <ContextItem
            color="danger"
            onClick={({ event }) => {
              confirmDelete({
                event,
                modalId: `delete-comment-${comment.id}`,
                title: t("feed.actions.deleteComment"),
                description: t("feed.deleteCommentConfirm"),
                onConfirm: () => comment.delete()
              });
              clearMenu();
            }}
            endDecorator={<TrashIcon weight="fill" />}
          >
            {t("feed.actions.deleteComment")}
          </ContextItem>
        )}
      </>
    );

    const menuGroups: ReactNode[] = [
      actionGroup,
      copyGroup,
      dangerGroup
    ].filter(Boolean);

    return (
      <ContextMenu
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        id={generateMenuIDs.comment(post.id, comment.id)}
        key={comment.id}
      >
        {menuGroups.map((group, index) => (
          <Fragment key={index}>
            {index > 0 && <Divider css={{ opacity: 0.5 }} />}
            {group}
          </Fragment>
        ))}
      </ContextMenu>
    );
  }
);
