import { Tooltip } from "@components/Tooltip";
import { formatSlowmodeCountdown } from "@mutualzz/client";
import { Typography } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";

export const CommandCooldown = ({ seconds }: { seconds: number }) => {
  const { t } = useTranslation("chat");
  if (seconds === 0) return null;

  const time = formatSlowmodeCountdown(seconds);
  return (
    <Tooltip content={t("commands.cooldown", { time })}>
      <Typography
        level="body-xs"
        textColor="muted"
        whiteSpace="nowrap"
        flexShrink={0}
        css={{ fontVariantNumeric: "tabular-nums" }}
      >
        {time}
      </Typography>
    </Tooltip>
  );
};
