import {
  type APIApplicationCommandOption,
  ApplicationCommandOptionType,
  DatePickerStyle,
  type InteractionOptionValue
} from "@mutualzz/types";
import { isDateInRange, parsePickedColor } from "@mutualzz/validators";
import { dateToValue, parseTypedDate } from "./optionDates";

export type OptionValue = InteractionOptionValue | File;

export interface PickedValue {
  text: string;
  value: OptionValue;
}

export interface OptionDraft {
  text: string;
  value?: OptionValue;
  values?: PickedValue[];
}

export type OptionProblem =
  | { key: "required" | "number" | "wholeNumber" | "choose" }
  | { key: "pickDate" | "pickTime" | "pickColor" | "pickFile" }
  | { key: "min" | "max" | "tooShort"; value: number }
  | { key: "minDate" | "maxDate"; date: string; style: DatePickerStyle };

export interface OptionResult {
  value?: OptionValue | OptionValue[];
  problem?: OptionProblem;
}

const MAX_OPTION_LENGTH = 2000;

export const getMaxLength = (option: APIApplicationCommandOption) =>
  ("maxLength" in option && option.maxLength) || MAX_OPTION_LENGTH;

export const isFileOption = (option: APIApplicationCommandOption) =>
  option.type === ApplicationCommandOptionType.File;

export const getMaxValues = (option: APIApplicationCommandOption) =>
  ("maxValues" in option && option.maxValues) || 1;

export const isListOption = (option: APIApplicationCommandOption) =>
  getMaxValues(option) > 1;

export const isFilled = (draft: OptionDraft | undefined) =>
  draft?.value !== undefined || (!draft?.text && !!draft?.values?.length);

const isNumeric = (option: APIApplicationCommandOption) =>
  option.type === ApplicationCommandOptionType.Integer ||
  option.type === ApplicationCommandOptionType.Number;

export const picksFromList = (option: APIApplicationCommandOption) =>
  ![
    ApplicationCommandOptionType.String,
    ApplicationCommandOptionType.Integer,
    ApplicationCommandOptionType.Number,
    ApplicationCommandOptionType.Date,
    ApplicationCommandOptionType.Color
  ].includes(option.type) ||
  ("choices" in option && !!option.choices);

export const hasAutocomplete = (option: APIApplicationCommandOption) =>
  "autocomplete" in option && !!option.autocomplete;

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

export const readTypedValue = (
  option: APIApplicationCommandOption,
  text: string,
  locale: string | undefined
) => {
  if (option.type === ApplicationCommandOptionType.Date) {
    const date = parseTypedDate(text, option.style, locale);
    return date ? dateToValue(date, option.style) : undefined;
  }
  if (option.type === ApplicationCommandOptionType.Color)
    return parsePickedColor(`#${text.trim().replace(/^#/, "")}`) ?? undefined;
  return undefined;
};

const findRangeProblem = (
  option: APIApplicationCommandOption,
  value: OptionValue
): OptionProblem | undefined => {
  if (option.type !== ApplicationCommandOptionType.Date) return undefined;

  const { min, max, style } = option;
  if (min && !isDateInRange({ min }, String(value)))
    return { key: "minDate", date: min, style };
  if (max && !isDateInRange({ max }, String(value)))
    return { key: "maxDate", date: max, style };
  return undefined;
};

export const readOption = (
  option: APIApplicationCommandOption,
  draft: OptionDraft | undefined
): OptionResult => {
  const text = draft?.text.trim() ?? "";

  if (isListOption(option) && draft?.values?.length)
    return text
      ? { problem: { key: "choose" } }
      : { value: draft.values.map(({ value }) => value) };
  if (draft?.value !== undefined) {
    const problem = findRangeProblem(option, draft.value);
    return problem ? { problem } : { value: draft.value };
  }
  if (!text) return option.required ? { problem: { key: "required" } } : {};
  if (isFileOption(option)) return { problem: { key: "pickFile" } };
  if (picksFromList(option)) return { problem: { key: "choose" } };
  if (option.type === ApplicationCommandOptionType.Date)
    return {
      problem: {
        key: option.style === DatePickerStyle.Date ? "pickDate" : "pickTime"
      }
    };
  if (option.type === ApplicationCommandOptionType.Color)
    return { problem: { key: "pickColor" } };
  if (isNumeric(option)) return readNumber(option, text);

  const minLength = "minLength" in option ? option.minLength : undefined;
  return minLength !== undefined && text.length < minLength
    ? { problem: { key: "tooShort", value: minLength } }
    : { value: text };
};
