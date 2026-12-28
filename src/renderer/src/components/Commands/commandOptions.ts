import {
  type APIApplicationCommandOption,
  ApplicationCommandOptionType,
  type InteractionOptionValue
} from "@mutualzz/types";

export interface OptionDraft {
  text: string;
  value?: InteractionOptionValue;
}

export type OptionProblem =
  | { key: "required" | "number" | "wholeNumber" | "choose" }
  | { key: "min" | "max"; value: number };

export interface OptionResult {
  value?: InteractionOptionValue;
  problem?: OptionProblem;
}

export const MAX_OPTION_LENGTH = 2000;

const isNumeric = (option: APIApplicationCommandOption) =>
  option.type === ApplicationCommandOptionType.Integer ||
  option.type === ApplicationCommandOptionType.Number;

export const picksFromList = (option: APIApplicationCommandOption) =>
  !(isNumeric(option) || option.type === ApplicationCommandOptionType.String) ||
  ("choices" in option && !!option.choices);

const readNumber = (
  option: APIApplicationCommandOption,
  text: string
): OptionResult => {
  const value = Number(text);
  if (!Number.isFinite(value)) return { problem: { key: "number" } };
  if (
    option.type === ApplicationCommandOptionType.Integer &&
    !Number.isSafeInteger(value)
  )
    return { problem: { key: "wholeNumber" } };

  const { minValue, maxValue } = option as {
    minValue?: number;
    maxValue?: number;
  };
  if (minValue !== undefined && value < minValue)
    return { problem: { key: "min", value: minValue } };
  if (maxValue !== undefined && value > maxValue)
    return { problem: { key: "max", value: maxValue } };
  return { value };
};

export const readOption = (
  option: APIApplicationCommandOption,
  draft: OptionDraft | undefined
): OptionResult => {
  const text = draft?.text.trim() ?? "";

  if (draft?.value !== undefined) return { value: draft.value };
  if (!text) return option.required ? { problem: { key: "required" } } : {};
  if (picksFromList(option)) return { problem: { key: "choose" } };
  return isNumeric(option) ? readNumber(option, text) : { value: text };
};
