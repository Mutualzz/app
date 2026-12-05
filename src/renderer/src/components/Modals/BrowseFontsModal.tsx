import { FontLibraryBrowser } from "@components/FontPicker/FontLibraryBrowser";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const BrowseFontsModal = observer(() => {
  const app = useAppStore();
  const { t } = useTranslation("settings");

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={4}
      borderRadius={12}
      direction="column"
      width="min(520px, 90vw)"
      css={{ maxHeight: "80vh", overflowY: "auto" }}
    >
      <Typography level="h5" fontWeight="bold" marginBottom={2}>
        {t("fonts.browse")}
      </Typography>
      <FontLibraryBrowser />
    </Paper>
  );
});
