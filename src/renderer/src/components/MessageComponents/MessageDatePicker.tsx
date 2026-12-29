import { type APIDatePicker, DatePickerStyle } from "@mutualzz/types";
import { Button, Stack } from "@mutualzz/ui-web";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DateField } from "./DateField";
import { MENU_WIDTH } from "./SelectMenu";

interface Props {
  picker: APIDatePicker;
  isBusy: boolean;
  isPending: boolean;
  onPick: (value: string) => Promise<boolean>;
}

export const MessageDatePicker = ({
  picker,
  isBusy,
  isPending,
  onPick
}: Props) => {
  const { t } = useTranslation("chat");
  const [value, setValue] = useState(picker.value ?? "");
  const [sentValue, setSentValue] = useState(picker.value ?? "");
  const placeholder =
    picker.placeholder ??
    t(
      picker.style === DatePickerStyle.Date
        ? "components.pickDate"
        : "components.pickTime"
    );

  const confirm = async () => {
    if (await onPick(value)) setSentValue(value);
  };

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      width={MENU_WIDTH}
      maxWidth="100%"
    >
      <DateField
        picker={picker}
        value={value}
        label={placeholder}
        placeholder={placeholder}
        disabled={picker.disabled || isBusy}
        onChange={setValue}
      />
      <Button
        size="sm"
        color="primary"
        loading={isPending}
        disabled={picker.disabled || isBusy || !value || value === sentValue}
        onClick={() => void confirm()}
      >
        {t("components.confirm")}
      </Button>
    </Stack>
  );
};
