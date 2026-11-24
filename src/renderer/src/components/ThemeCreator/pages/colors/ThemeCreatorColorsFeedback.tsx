import { ProfileInspectorGroup } from "@components/Profile/editor/ProfileInspectorField";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { ThemeCreatorColorField } from "../../ThemeCreatorColorField";

const statusColors = ["success", "danger", "warning", "info"] as const;

export const ThemeCreatorColorsFeedback = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, setColor } = app.themeCreator;

  return (
    <Stack direction="column" spacing={4}>
      <ProfileInspectorGroup title={t("themeCreator.groups.brand")}>
        <ThemeCreatorColorField
          label={t("themeCreator.colors.primary")}
          hint={
            <>
              {t("themeCreator.colors.primaryDescription")}
              <br />
              {t("themeCreator.colors.primaryIconsHint")}
            </>
          }
          value={values.colors.primary}
          onChange={(color) => setColor("primary", color)}
        />
        <ThemeCreatorColorField
          label={t("themeCreator.colors.neutral")}
          hint={t("themeCreator.colors.neutralDescription")}
          value={values.colors.neutral}
          onChange={(color) => setColor("neutral", color)}
        />
      </ProfileInspectorGroup>

      <ProfileInspectorGroup title={t("themeCreator.groups.status")}>
        {statusColors.map((statusColor) => (
          <ThemeCreatorColorField
            key={statusColor}
            label={t(`themeCreator.colors.${statusColor}`)}
            hint={t(`themeCreator.colors.${statusColor}Description`)}
            value={values.colors[statusColor]}
            onChange={(color) => setColor(statusColor, color)}
          />
        ))}
      </ProfileInspectorGroup>
    </Stack>
  );
});
