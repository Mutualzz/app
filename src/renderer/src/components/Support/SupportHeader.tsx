import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ArrowLeftIcon, LifebuoyIcon, XIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { navigateToResumeRoute } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  title: string;
  onBack?: () => void;
}

export const SupportHeader = observer(({ title, onBack }: Props) => {
  const { t } = useTranslation("common");
  const app = useAppStore();
  const navigate = useNavigate();

  return (
    <Stack
      direction="row"
      alignItems="center"
      flexShrink={0}
      width="100%"
      css={{ gap: 12, padding: "14px 4px" }}
    >
      {onBack ? (
        <Tooltip content={t("back")}>
          <IconButton size="sm" aria-label={t("back")} onClick={onBack}>
            <ArrowLeftIcon />
          </IconButton>
        </Tooltip>
      ) : (
        <LifebuoyIcon size={22} weight="fill" aria-hidden />
      )}
      <Typography level="title-lg" fontWeight={700} css={{ flex: 1 }}>
        {title}
      </Typography>
      {app.token && (
        <Tooltip content={t("close")}>
          <IconButton
            size="sm"
            aria-label={t("close")}
            onClick={() => navigateToResumeRoute(app, navigate)}
          >
            <XIcon />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
});
