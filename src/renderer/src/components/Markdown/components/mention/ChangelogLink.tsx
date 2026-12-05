import { useChangelog } from "@components/Changelog/useChangelog";
import { UserSettingsModal } from "@components/UserSettings/UserSettingsModal";
import { useModal } from "@contexts/Modal.context";
import { type Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { SparkleIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { LinkPill, type LinkPillSlateProps } from "./LinkPill";

interface Props extends LinkPillSlateProps {
  changelogId: Snowflake;
}

export const ChangelogLink = ({ changelogId, attributes, children }: Props) => {
  const { t } = useTranslation("chat");
  const { openModal } = useModal();
  const { data: changelog } = useChangelog(changelogId);

  return (
    <LinkPill
      attributes={attributes}
      onOpen={() =>
        openModal(
          "user-settings",
          <UserSettingsModal redirectTo="whats-new" changelogId={changelogId} />
        )
      }
      content={
        <>
          <SparkleIcon weight="fill" size={14} />
          <Typography lineHeight={1}>
            {changelog?.title ?? t("mentions.changelog")}
          </Typography>
        </>
      }
    >
      {children}
    </LinkPill>
  );
};
