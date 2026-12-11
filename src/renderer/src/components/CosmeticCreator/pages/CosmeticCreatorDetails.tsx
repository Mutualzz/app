import { ProfileInspectorField } from "@components/Profile/editor/ProfileInspectorField";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";

export const CosmeticCreatorDetails = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.cosmeticCreator;
  const { values, errors, setValues } = creator;

  return (
    <Stack direction="column" spacing={3}>
      <ProfileInspectorField
        label={t("cosmeticCreator.details.name")}
        hint={t("cosmeticCreator.details.nameHint")}
      >
        <Input
          size="sm"
          fullWidth
          maxLength={32}
          value={values.name}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            setValues({ name: event.target.value })
          }
        />
        {errors.name && (
          <Typography level="body-xs" variant="plain" color="danger">
            {errors.name}
          </Typography>
        )}
      </ProfileInspectorField>

      <ProfileInspectorField
        label={t("cosmeticCreator.details.description")}
        hint={t("cosmeticCreator.details.descriptionHint")}
      >
        <Input
          size="sm"
          fullWidth
          maxLength={500}
          value={values.description}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            setValues({ description: event.target.value })
          }
        />
        {errors.description && (
          <Typography level="body-xs" variant="plain" color="danger">
            {errors.description}
          </Typography>
        )}
      </ProfileInspectorField>

      {values.kind === "profileEffect" && (
        <SettingsToggleRow
          title={t("cosmeticCreator.details.showOnProfilePage")}
          description={t("cosmeticCreator.details.showOnProfilePageHint")}
          checked={!!values.spec.showOnProfilePage}
          onChange={(checked) => creator.setShowOnProfilePage(checked)}
        />
      )}
    </Stack>
  );
});
