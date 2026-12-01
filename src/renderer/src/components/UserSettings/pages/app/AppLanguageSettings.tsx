import {
  type AppLocale,
  localeNativeNames,
  supportedLocales
} from "@mutualzz/i18n";
import { getPreferredLocale, setPreferredLocale } from "@renderer/i18n";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  SettingsSection,
  SettingsSelectField
} from "@components/UserSettings/SettingsField";

export const AppLanguageSettings = observer(() => {
  const { t } = useTranslation("common");
  const [preferredLocale, setPreferredLocaleState] = useState<
    AppLocale | "system"
  >(() => getPreferredLocale() ?? "system");

  return (
    <SettingsSection title={t("language.title")}>
      <SettingsSelectField
        title={t("language.title")}
        description={t("language.description")}
        value={preferredLocale}
        onChange={(value) => {
          const next = value as AppLocale | "system";
          setPreferredLocaleState(next);
          setPreferredLocale(next);
        }}
        options={[
          { value: "system", label: t("language.systemDefault") },
          ...supportedLocales.map((locale) => ({
            value: locale,
            label: localeNativeNames[locale]
          }))
        ]}
      />
    </SettingsSection>
  );
});
