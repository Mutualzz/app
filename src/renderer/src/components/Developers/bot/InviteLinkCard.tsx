import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { Stack, Typography } from "@mutualzz/ui-web";
import { copyText } from "@utils/copyText";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  title: string;
  description: string;
  link: string;
}

export const InviteLinkCard = ({ title, description, link }: Props) => {
  const { t } = useTranslation("settings");

  const copyLink = async () => {
    await copyText(link);
    toast.success(t("applications.copied"));
  };

  return (
    <SettingsCard title={title} description={description}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Typography
          level="body-sm"
          fontFamily="monospace"
          flex={1}
          minWidth={0}
          css={{ overflowWrap: "anywhere", userSelect: "text" }}
        >
          {link}
        </Typography>
        <Button
          size="sm"
          variant="outlined"
          onClick={() => void copyLink()}
          css={{ flexShrink: 0 }}
        >
          {t("bot.copyLink")}
        </Button>
      </Stack>
    </SettingsCard>
  );
};
