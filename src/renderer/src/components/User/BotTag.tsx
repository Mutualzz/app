import { formatColor, styled } from "@mutualzz/ui-core";
import { isBotUser } from "@utils/botUser";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const Tag = styled("span")(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  height: 16,
  padding: `0 ${theme.spacing(1)}`,
  borderRadius: 4,
  fontSize: "0.65rem",
  fontWeight: 700,
  letterSpacing: "0.02em",
  color: theme.colors.primary,
  background: formatColor(theme.colors.primary, { alpha: 18, format: "hexa" }),
  flexShrink: 0
}));

interface Props {
  user?: Parameters<typeof isBotUser>[0];
}

export const BotTag = observer(({ user }: Props) => {
  const { t } = useTranslation("common");

  if (!isBotUser(user)) return null;

  return <Tag>{t("botTag")}</Tag>;
});
