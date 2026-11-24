import { CompactFontPicker } from "@components/Profile/editor/CompactFontPicker";
import { useAppStore } from "@hooks/useStores";
import { extractPrimaryFontFamily } from "@mutualzz/ui-core";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const ThemeCreatorFontField = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, setFontFamily } = app.themeCreator;

  return (
    <CompactFontPicker
      label={t("themeCreator.colors.appFont")}
      description={t("themeCreator.colors.appFontDescriptionShort")}
      allowClear={false}
      fontOwnerId={app.account?.id}
      value={
        extractPrimaryFontFamily(values.typography.fontFamily) ??
        values.typography.fontFamily
      }
      onChange={(family) => setFontFamily(family)}
    />
  );
});
