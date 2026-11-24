import { ProfileInspectorGroup } from "@components/Profile/editor/ProfileInspectorField";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { applyAdaptiveThemeValues } from "@utils/adaptation";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { findWorstContrastIssue } from "../../contrast";
import { ThemeCreatorColorField } from "../../ThemeCreatorColorField";
import { ThemeCreatorFontField } from "../../ThemeCreatorFontField";
import { ThemeCreatorTextSizes } from "../../ThemeCreatorTextSizes";

export const ThemeCreatorColorsAdaptive = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, setBackground, setColor, setTextColor } = app.themeCreator;

  const generatedIssue = findWorstContrastIssue(
    applyAdaptiveThemeValues(values)
  );
  const baseColorWarning = generatedIssue
    ? t("themeCreator.contrast.adaptiveLow", {
        textColor: t(
          `themeCreator.colors.${generatedIssue.textColor}TextShort`
        ),
        ratio: generatedIssue.ratio.toFixed(1),
        target: generatedIssue.target
      })
    : null;

  return (
    <Stack direction="column" spacing={4}>
      <ThemeCreatorFontField />

      <ProfileInspectorGroup title={t("themeCreator.categories.colors")}>
        <ThemeCreatorColorField
          label={t("themeCreator.colors.baseColor")}
          hint={t("themeCreator.colors.baseColorDescription")}
          value={values.colors.background}
          allowGradient
          warning={baseColorWarning}
          onChange={setBackground}
        />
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
          label={t("themeCreator.colors.baseText")}
          hint={
            <>
              {t("themeCreator.colors.primaryTextDescription")}
              <br />
              {t("themeCreator.colors.primaryTextHint")}
            </>
          }
          value={values.typography.colors.primary}
          onChange={(color) => setTextColor("primary", color)}
        />
      </ProfileInspectorGroup>

      <ThemeCreatorTextSizes />
    </Stack>
  );
});
