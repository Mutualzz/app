import {
  type APIApplicationCommandOption,
  ApplicationCommandOptionType,
  DatePickerStyle
} from "@mutualzz/types";
import { type ColorLike, colorLikeToHex } from "@mutualzz/ui-core";
import {
  Calendar,
  clampDate,
  ColorPicker,
  Divider,
  Stack,
  TimePicker,
  useUiLocale
} from "@mutualzz/ui-web";
import type { KeyboardEvent, PropsWithChildren } from "react";
import type { OptionDraft } from "./commandOptions";
import { dateToValue, formatDate, readDate } from "./optionDates";

const FIRST_COLOR = "#5865f2";

interface Props {
  option: APIApplicationCommandOption;
  draft: OptionDraft | undefined;
  onChange: (draft: OptionDraft) => void;
  onPick: (draft: OptionDraft) => void;
  onSubmit: () => void;
}

export const hasPicker = ({ type }: APIApplicationCommandOption) =>
  type === ApplicationCommandOptionType.Date ||
  type === ApplicationCommandOptionType.Color;

const PickerArea = ({
  children,
  onSubmit
}: PropsWithChildren<Pick<Props, "onSubmit">>) => (
  <Stack
    direction="row"
    spacing={2}
    px={2}
    pb={1}
    flexShrink={0}
    onKeyDown={(event: KeyboardEvent) => {
      if (event.key === "Escape") return;
      event.stopPropagation();
      const isOnControl = (event.target as Element).closest("button, input");
      if (event.key !== "Enter" || event.repeat || isOnControl) return;
      event.preventDefault();
      onSubmit();
    }}
  >
    {children}
  </Stack>
);

export const OptionPicker = ({
  option,
  draft,
  onChange,
  onPick,
  onSubmit
}: Props) => {
  const locale = useUiLocale();
  const value = draft?.value === undefined ? undefined : String(draft.value);

  if (option.type === ApplicationCommandOptionType.Color)
    return (
      <PickerArea onSubmit={onSubmit}>
        <ColorPicker
          value={(value ?? FIRST_COLOR).toUpperCase() as ColorLike}
          onChange={(color) => {
            const hexColor = colorLikeToHex(color)?.slice(0, 7).toLowerCase();
            if (hexColor) onChange({ text: hexColor, value: hexColor });
          }}
        />
      </PickerArea>
    );

  if (option.type !== ApplicationCommandOptionType.Date) return null;

  const { style } = option;
  const isDateOnly = style === DatePickerStyle.Date;
  const date = readDate(value, style);
  const min = readDate(option.min, style);
  const max = readDate(option.max, style);

  const pickDate = (picked: Date) => {
    const allowed = clampDate(picked, min, max);
    const nextDraft = {
      text: formatDate(allowed, style, locale),
      value: dateToValue(allowed, style)
    };
    if (isDateOnly) onPick(nextDraft);
    else onChange(nextDraft);
  };

  return (
    <PickerArea onSubmit={onSubmit}>
      <Calendar
        value={date}
        min={min}
        max={max}
        locale={locale}
        onChange={pickDate}
      />
      {!isDateOnly && (
        <>
          <Divider orientation="vertical" />
          <TimePicker
            value={date}
            min={min}
            max={max}
            locale={locale}
            onChange={pickDate}
          />
        </>
      )}
    </PickerArea>
  );
};
