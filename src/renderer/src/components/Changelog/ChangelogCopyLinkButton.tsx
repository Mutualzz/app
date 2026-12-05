import { Button } from "@components/Button";
import type { Snowflake } from "@mutualzz/types";
import { LinkIcon } from "@phosphor-icons/react";
import { buildChangelogUrl } from "@utils/appUrl";
import { copyText } from "@utils/copyText";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface ChangelogCopyLinkButtonProps {
  changelogId: Snowflake;
}

export const ChangelogCopyLinkButton = ({
  changelogId
}: ChangelogCopyLinkButtonProps) => {
  const { t } = useTranslation(["chat", "space"]);

  const copyLink = async () => {
    await copyText(buildChangelogUrl(changelogId));
    toast.success(t("space:invites.copiedToClipboard"));
  };

  return (
    <Button
      size="sm"
      variant="soft"
      color="neutral"
      startDecorator={<LinkIcon />}
      onClick={() => void copyLink()}
    >
      {t("chat:contextMenu.copyLink")}
    </Button>
  );
};
