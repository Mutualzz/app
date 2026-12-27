import type { APISpaceGuide } from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { LinearProgress, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CaretRightIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { guideRulesTodo, spaceGuideProgress } from "./spaceGuide.utils";

interface Props {
  space: Space;
  guide: APISpaceGuide;
  onClick: () => void;
}

export const GuideGetStarted = observer(({ space, guide, onClick }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const progress = spaceGuideProgress(guide, guideRulesTodo(space));

  if (progress.total === 0 || progress.done === progress.total) return null;

  return (
    <Stack ml={1.5} mr={2.5}>
      <button
        type="button"
        onClick={onClick}
        css={{
          display: "flex",
          flexDirection: "column",
          gap: theme.spacing(1.5),
          width: "100%",
          padding: `${theme.spacing(1.5)} ${theme.spacing(3)}`,
          borderRadius: 6,
          border: "none",
          background: "transparent",
          color: theme.typography.colors.primary,
          font: "inherit",
          textAlign: "left",
          cursor: "pointer",
          "&:hover": {
            background: formatColor(theme.colors.neutral, {
              alpha: 8,
              format: "hexa"
            })
          }
        }}
      >
        <Stack direction="row" alignItems="center" width="100%" spacing={1}>
          <Typography level="label-sm" fontWeight={700} flex={1}>
            {t("guide.getStarted")}
          </Typography>
          <Typography level="body-xs" textColor="muted">
            {t("guide.progress", {
              done: progress.done,
              total: progress.total
            })}
          </Typography>
          <CaretRightIcon size={12} weight="bold" />
        </Stack>
        <LinearProgress
          aria-label={t("guide.getStarted")}
          length="100%"
          thickness={4}
          determinate
          value={(progress.done / progress.total) * 100}
          color="success"
        />
      </button>
    </Stack>
  );
});
