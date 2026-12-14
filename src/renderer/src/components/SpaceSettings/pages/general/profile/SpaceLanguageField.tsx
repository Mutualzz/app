import { SpaceProfileField } from "./SpaceProfileField";
import { Option, Select } from "@mutualzz/ui-web";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export const SPACE_LOCALES = [
  "ar",
  "az",
  "bg",
  "bn",
  "cs",
  "da",
  "de",
  "el",
  "en",
  "es",
  "et",
  "fa",
  "fi",
  "fil",
  "fr",
  "he",
  "hi",
  "hr",
  "hu",
  "hy",
  "id",
  "it",
  "ja",
  "ka",
  "kk",
  "ko",
  "lt",
  "lv",
  "ms",
  "nl",
  "no",
  "pl",
  "pt",
  "pt-BR",
  "ro",
  "ru",
  "sk",
  "sl",
  "sr",
  "sv",
  "th",
  "tr",
  "uk",
  "ur",
  "vi",
  "zh-CN",
  "zh-TW"
];

const NO_LANGUAGE = "none";

interface Props {
  locale: string | null;
  onChange: (locale: string | null) => void;
  disabled?: boolean;
}

export const useSpaceLanguageOptions = (locale: string | null) => {
  const { i18n } = useTranslation();

  return useMemo(() => {
    const displayNames = new Intl.DisplayNames([i18n.language], {
      type: "language"
    });
    const codes =
      locale && !SPACE_LOCALES.includes(locale)
        ? [...SPACE_LOCALES, locale]
        : SPACE_LOCALES;
    return codes
      .map((code) => ({ code, name: displayNames.of(code) ?? code }))
      .sort((first, second) => first.name.localeCompare(second.name));
  }, [i18n.language, locale]);
};

export const SpaceLanguageField = ({ locale, onChange, disabled }: Props) => {
  const { t } = useTranslation("space");
  const options = useSpaceLanguageOptions(locale);

  return (
    <SpaceProfileField
      label={t("profile.language")}
      description={t("profile.languageHint")}
    >
      <Select
        css={{ width: 280 }}
        size="sm"
        color="neutral"
        variant="outlined"
        aria-label={t("profile.language")}
        value={locale ?? NO_LANGUAGE}
        disabled={disabled}
        onValueChange={(value) => {
          if (typeof value !== "string") return;
          onChange(value === NO_LANGUAGE ? null : value);
        }}
      >
        <Option value={NO_LANGUAGE}>{t("profile.noLanguage")}</Option>
        {options.map((option) => (
          <Option key={option.code} value={option.code}>
            {option.name}
          </Option>
        ))}
      </Select>
    </SpaceProfileField>
  );
};
