import { DatePickerStyle } from "@mutualzz/types";
import {
  createDisplayFormatter,
  type DateTimeType,
  formatDateTimeValue,
  getLocaleHourCycle,
  parseDateTimeValue,
  parseDisplayValue
} from "@mutualzz/ui-web";

export const getDateType = (style: DatePickerStyle): DateTimeType =>
  style === DatePickerStyle.Date ? "date" : "datetime-local";

export const readDate = (value: string | undefined, style: DatePickerStyle) => {
  if (!value) return null;
  return style === DatePickerStyle.Date
    ? parseDateTimeValue(value, "date")
    : new Date(value);
};

export const dateToValue = (date: Date, style: DatePickerStyle) =>
  style === DatePickerStyle.Date
    ? formatDateTimeValue(date, "date")
    : date.toISOString();

const getFormatter = (style: DatePickerStyle, locale: string | undefined) =>
  createDisplayFormatter(
    locale,
    getDateType(style),
    getLocaleHourCycle(locale)
  );

export const formatDate = (
  date: Date,
  style: DatePickerStyle,
  locale: string | undefined
) => getFormatter(style, locale).format(date);

export const parseTypedDate = (
  text: string,
  style: DatePickerStyle,
  locale: string | undefined
) => {
  const type = getDateType(style);
  const isoText = text.trim().replace(" ", "T");
  return (
    parseDateTimeValue(isoText, type) ??
    parseDisplayValue(
      text,
      getFormatter(style, locale),
      type,
      getLocaleHourCycle(locale)
    )
  );
};
