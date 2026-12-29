import { toDatetimeLocalValue } from "@mutualzz/client";
import { type APIDatePickerSettings, DatePickerStyle } from "@mutualzz/types";
import { Input } from "@mutualzz/ui-web";

const ALMOST_A_MINUTE_MS = 59_999;

interface Props {
  picker: APIDatePickerSettings;
  value: string;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export const DateField = ({
  picker,
  value,
  label,
  placeholder,
  disabled,
  onChange
}: Props) => {
  const isDateOnly = picker.style === DatePickerStyle.Date;

  const toLocal = (time: string | undefined, roundUpMs = 0) => {
    if (!time || isDateOnly) return time;
    return toDatetimeLocalValue(new Date(Date.parse(time) + roundUpMs));
  };
  const fromLocal = (local: string) =>
    !local || isDateOnly ? local : new Date(local).toISOString();

  return (
    <Input
      type={isDateOnly ? "date" : "datetime-local"}
      size="sm"
      fullWidth
      aria-label={label}
      placeholder={placeholder}
      disabled={disabled}
      min={toLocal(picker.min, ALMOST_A_MINUTE_MS)}
      max={toLocal(picker.max)}
      value={toLocal(value) ?? ""}
      onChange={(local: string) => onChange(fromLocal(local))}
    />
  );
};
