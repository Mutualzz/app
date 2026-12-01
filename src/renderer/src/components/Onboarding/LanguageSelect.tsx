import {
  type AppLocale,
  localeNativeNames,
  supportedLocales
} from "@mutualzz/i18n";
import { Option, Select } from "@mutualzz/ui-web";
import { getPreferredLocale, setPreferredLocale } from "@renderer/i18n";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const LanguageSelect = () => {
  const { t } = useTranslation("common");
  const [locale, setLocale] = useState<AppLocale | "system">(
    () => getPreferredLocale() ?? "system"
  );

  return (
    <Select
      css={{ width: 200, flexShrink: 0 }}
      size="sm"
      color="neutral"
      variant="outlined"
      aria-label={t("language.title")}
      value={locale}
      onValueChange={(value) => {
        if (typeof value !== "string") return;
        const nextLocale = value as AppLocale | "system";
        setLocale(nextLocale);
        setPreferredLocale(nextLocale);
      }}
    >
      <Option value="system">{t("language.systemDefault")}</Option>
      {supportedLocales.map((supportedLocale) => (
        <Option key={supportedLocale} value={supportedLocale}>
          {localeNativeNames[supportedLocale]}
        </Option>
      ))}
    </Select>
  );
};
