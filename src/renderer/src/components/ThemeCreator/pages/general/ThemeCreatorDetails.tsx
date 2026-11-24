import { ProfileInspectorField } from "@components/Profile/editor/ProfileInspectorField";
import { useAppStore } from "@hooks/useStores";
import { Checkbox, Input, Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";

export const ThemeCreatorDetails = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, errors, setValues } = app.themeCreator;

  return (
    <Stack direction="column" spacing={3}>
      <ProfileInspectorField
        label={t("themeCreator.details.themeName")}
        hint={t("themeCreator.details.themeNameDescription")}
      >
        <Input
          size="sm"
          fullWidth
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
        label={t("themeCreator.details.themeDescription")}
        hint={t("themeCreator.details.themeDescriptionHint")}
      >
        <Input
          size="sm"
          fullWidth
          value={values.description ?? ""}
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

      <Checkbox
        size="sm"
        label={t("themeCreator.sidebar.adaptColorsAutomatically")}
        checked={values.adaptive}
        onChange={(event) => setValues({ adaptive: event.target.checked })}
      />
    </Stack>
  );
});
