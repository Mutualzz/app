import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { ButtonGroup, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { useSettingsDrafts } from "./SettingsDrafts.context";

export const SettingsUnsavedBar = observer(() => {
  const { t } = useTranslation();
  const app = useAppStore();
  const { drafts } = useSettingsDrafts();

  if (drafts.length === 0) return null;

  const saving = drafts.some((draft) => draft.saving);
  const canSave = drafts.every((draft) => draft.canSave);

  return (
    <Paper
      role="status"
      variant="elevation"
      elevation={app.settings?.preferEmbossed ? 5 : 3}
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      flexShrink={0}
      borderRadius={12}
      mx={2}
      mb={2}
      py={2}
      px={3}
    >
      <Typography level="body-sm">{t("space:roles.unsavedChanges")}</Typography>
      <ButtonGroup spacing={10}>
        <Button
          color="danger"
          variant="plain"
          disabled={saving}
          onClick={() => drafts.forEach((draft) => draft.onReset())}
        >
          {t("common:reset")}
        </Button>
        <Button
          variant="solid"
          color="success"
          loading={saving}
          disabled={saving || !canSave}
          onClick={() => drafts.forEach((draft) => draft.onSave())}
        >
          {t("common:saveChanges")}
        </Button>
      </ButtonGroup>
    </Paper>
  );
});
