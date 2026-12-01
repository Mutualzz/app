import { Link, Stack, Typography } from "@mutualzz/ui-web";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  count?: number;
  isExpanded?: boolean;
  onToggle: () => void;
}

export const BlockedMessagesNotice = ({
  count = 1,
  isExpanded = false,
  onToggle
}: Props) => {
  const { t } = useTranslation("chat");

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    onToggle();
  };

  return (
    <Stack direction="row" alignItems="center" spacing={0.75}>
      <Typography level="body-sm" textColor="secondary">
        {t("blockedMessages.count", { count })}
      </Typography>
      <Link
        textColor="accent"
        level="body-sm"
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onKeyDown={handleKeyDown}
        onClick={(event) => {
          event.stopPropagation();
          onToggle();
        }}
      >
        {t(isExpanded ? "blockedMessages.hide" : "blockedMessages.show")}
      </Link>
    </Stack>
  );
};
