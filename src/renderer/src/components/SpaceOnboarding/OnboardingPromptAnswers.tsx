import {
  type APIOnboardingPrompt,
  OnboardingPromptType
} from "@mutualzz/types";
import { Option, Select } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";
import {
  OnboardingAnswerGrid,
  OnboardingAnswerTile
} from "./OnboardingAnswerTile";

interface Props {
  prompt: Pick<APIOnboardingPrompt, "type" | "title" | "singleSelect"> & {
    options: (Pick<
      APIOnboardingPrompt["options"][number],
      "title" | "description" | "emojiUnicode" | "emojiId"
    > & { key: string })[];
  };
  selected: string[];
  disabled?: boolean;
  columns?: number;
  onChange: (selected: string[]) => void;
}

export const OnboardingPromptAnswers = ({
  prompt,
  selected,
  disabled,
  columns,
  onChange
}: Props) => {
  const { t } = useTranslation("space");

  const toggle = (key: string) => {
    if (prompt.singleSelect) {
      onChange(selected.includes(key) ? [] : [key]);
      return;
    }
    onChange(
      selected.includes(key)
        ? selected.filter((selectedKey) => selectedKey !== key)
        : [...selected, key]
    );
  };

  if (prompt.type === OnboardingPromptType.Dropdown)
    return (
      <Select
        color="neutral"
        multiple={!prompt.singleSelect}
        disabled={disabled}
        placeholder={t("onboarding.flow.dropdownPlaceholder")}
        aria-label={prompt.title}
        value={prompt.singleSelect ? (selected[0] ?? "") : selected}
        onValueChange={(value) =>
          onChange(
            Array.isArray(value)
              ? value.map(String)
              : value === ""
                ? []
                : [String(value)]
          )
        }
      >
        {prompt.options.map((option) => (
          <Option key={option.key} value={option.key}>
            {option.title}
          </Option>
        ))}
      </Select>
    );

  return (
    <div
      role={prompt.singleSelect ? "radiogroup" : "group"}
      aria-label={prompt.title}
    >
      <OnboardingAnswerGrid columns={columns}>
        {prompt.options.map((option) => (
          <OnboardingAnswerTile
            key={option.key}
            role={prompt.singleSelect ? "radio" : "checkbox"}
            selected={selected.includes(option.key)}
            disabled={disabled}
            onClick={() => toggle(option.key)}
            emojiId={option.emojiId}
            emojiUnicode={option.emojiUnicode}
            title={option.title}
            description={option.description || undefined}
          />
        ))}
      </OnboardingAnswerGrid>
    </div>
  );
};
