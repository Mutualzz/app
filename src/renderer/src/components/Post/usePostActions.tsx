import { ReportContentModal } from "@components/Modals/ReportContentModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { useConfirmDelete } from "@hooks/useConfirmDelete";
import type { Post } from "@stores/objects/Post";
import { buildPostUrl } from "@utils/appUrl";
import { copyText } from "@utils/copyText";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export const usePostActions = (post: Post) => {
  const app = useAppStore();
  const { openModal } = useModal();
  const confirmDeleteAction = useConfirmDelete();
  const { t } = useTranslation("chat");
  const { t: tSpace } = useTranslation("space");

  const isOwnPost = post.authorId === app.account?.id;

  const copyLink = async () => {
    await copyText(buildPostUrl(post.id));
    toast.success(tSpace("invites.copiedToClipboard"));
  };

  const copyContent = async () => {
    if (!post.content) return;
    await copyText(post.content);
  };

  const confirmDelete = (event?: { shiftKey: boolean }) => {
    confirmDeleteAction({
      event,
      modalId: `delete-post-${post.id}`,
      title: t("feed.actions.deletePost"),
      description: t("feed.deletePostConfirm"),
      onConfirm: () => post.delete()
    });
  };

  const canToggleNsfw =
    isOwnPost &&
    !post.nsfwDetected &&
    (post.nsfw || !!app.settings?.nsfwEnabled);

  const toggleNsfw = async () => {
    try {
      await post.setNsfw(!post.nsfw);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  const report = () => {
    openModal(
      `report-post-${post.id}`,
      <ReportContentModal
        targetType="post"
        targetId={post.id}
        contentLabel={t("feed.report.thisPost")}
        modalId={`report-post-${post.id}`}
      />
    );
  };

  return {
    canDelete: isOwnPost,
    canReport: !isOwnPost,
    canCopyContent: !!post.content,
    canToggleNsfw,
    isNsfw: post.nsfw,
    toggleNsfw,
    copyLink,
    copyContent,
    confirmDelete,
    report
  };
};
