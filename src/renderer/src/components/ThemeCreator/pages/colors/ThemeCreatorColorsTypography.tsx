import { ProfileInspectorGroup } from "@components/Profile/editor/ProfileInspectorField";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import {
  contrastTextColors,
  findContrastIssue,
  type ContrastTextColor
} from "../../contrast";
import { ThemeCreatorColorField } from "../../ThemeCreatorColorField";
import { ThemeCreatorFontField } from "../../ThemeCreatorFontField";
import { ThemeCreatorTextSizes } from "../../ThemeCreatorTextSizes";

export const ThemeCreatorColorsTypography = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, setTextColor } = app.themeCreator;

  const contrastWarning = (textColor: ContrastTextColor) => {
    const issue = findContrastIssue(values, textColor);
    if (!issue) return null;

    return t("themeCreator.contrast.low", {
      ratio: issue.ratio.toFixed(1),
      target: issue.target,
      surface: t(`themeCreator.contrast.${issue.surface}`)
    });
  };

  return (
    <Stack direction="column" spacing={4}>
      <ThemeCreatorFontField />

      <ProfileInspectorGroup title={t("themeCreator.groups.text")}>
        {contrastTextColors.map((textColor) => (
          <ThemeCreatorColorField
            key={textColor}
            label={t(`themeCreator.colors.${textColor}Text`)}
            warning={contrastWarning(textColor)}
            hint={
              textColor === "primary" ? (
                <>
                  {t("themeCreator.colors.primaryTextDescription")}
                  <br />
                  {t("themeCreator.colors.primaryTextHint")}
                </>
              ) : (
                t(`themeCreator.colors.${textColor}TextDescription`)
              )
            }
            value={values.typography.colors[textColor]}
            onChange={(color) => setTextColor(textColor, color)}
          />
        ))}
      </ProfileInspectorGroup>

      <ThemeCreatorTextSizes />
    </Stack>
  );
});
