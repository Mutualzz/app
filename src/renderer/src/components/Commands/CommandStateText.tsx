import {
  CircularProgress,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { WarningCircleIcon } from "@phosphor-icons/react";
import type { CommandState } from "@stores/objects/Message";
import { useTranslation } from "react-i18next";

interface Props {
  state: CommandState;
  botName: string;
}

export const CommandStateText = ({ state, botName }: Props) => {
  const { t } = useTranslation("chat");
  const { theme } = useTheme();

  if (state.status === "failed")
    return (
      <Stack direction="row" alignItems="center" spacing={1}>
        <WarningCircleIcon weight="fill" color={theme.colors.danger} />
        <Typography role="alert" textColor={theme.colors.danger}>
          {state.error ?? t("commands.noResponse", { name: botName })}
        </Typography>
      </Stack>
    );

  return (
    <Stack direction="row" alignItems="center" spacing={1.5}>
      <CircularProgress size={16} />
      <Typography role="status" textColor="muted">
        {state.status === "thinking"
          ? t("commands.thinking", { name: botName })
          : t("commands.sending")}
      </Typography>
    </Stack>
  );
};
