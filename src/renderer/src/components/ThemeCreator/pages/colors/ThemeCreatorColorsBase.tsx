import { ProfileInspectorGroup } from "@components/Profile/editor/ProfileInspectorField";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { ThemeCreatorColorField } from "../../ThemeCreatorColorField";

export const ThemeCreatorColorsBase = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, setBackground, setColor, setCommonColor } = app.themeCreator;

  return (
    <Stack direction="column" spacing={4}>
      <ProfileInspectorGroup title={t("themeCreator.groups.surfaces")}>
        <ThemeCreatorColorField
          label={t("themeCreator.colors.background")}
          hint={t("themeCreator.colors.backgroundDescription")}
          value={values.colors.background}
          allowGradient
          onChange={setBackground}
        />

        <ThemeCreatorColorField
          label={t("themeCreator.colors.surface")}
          hint={
            <>
              {t("themeCreator.colors.surfaceDescription")}
              <br />
              {t("themeCreator.colors.surfaceInfo")}
              <br />
              {t("themeCreator.colors.surfaceEmbossedHint")}
            </>
          }
          value={values.colors.surface}
          allowGradient
          onChange={(color) => setColor("surface", color)}
        />
      </ProfileInspectorGroup>

      <ProfileInspectorGroup title={t("themeCreator.groups.common")}>
        <ThemeCreatorColorField
          label={t("themeCreator.colors.black")}
          hint={t("themeCreator.colors.blackDescription")}
          value={values.colors.common.black}
          onChange={(color) => setCommonColor("black", color)}
        />
        <ThemeCreatorColorField
          label={t("themeCreator.colors.white")}
          hint={t("themeCreator.colors.whiteDescription")}
          value={values.colors.common.white}
          onChange={(color) => setCommonColor("white", color)}
        />
      </ProfileInspectorGroup>
    </Stack>
  );
});
