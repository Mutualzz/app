import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ticketDividerLine, useIsTicketViewNarrow } from "./TicketSplitView";

interface Props {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  onBack: () => void;
}

export const TicketPaneHeader = ({
  title,
  subtitle,
  trailing,
  onBack
}: Props) => {
  const { t } = useTranslation("common");
  const narrow = useIsTicketViewNarrow();

  return (
    <Stack
      direction="row"
      alignItems="center"
      flexShrink={0}
      gap={3}
      py={2.5}
      px={5}
      css={{ minHeight: 64, borderBottom: ticketDividerLine }}
    >
      {narrow && (
        <Tooltip content={t("back")}>
          <IconButton size="sm" aria-label={t("back")} onClick={onBack}>
            <ArrowLeftIcon />
          </IconButton>
        </Tooltip>
      )}
      <Stack direction="column" flex={1} minWidth={0} gap={0.5}>
        <Typography
          level="title-md"
          fontWeight={700}
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography level="body-xs" textColor="muted">
            {subtitle}
          </Typography>
        )}
      </Stack>
      {trailing}
    </Stack>
  );
};
