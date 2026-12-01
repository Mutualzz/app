import {
  Input,
  Option,
  Select,
  Stack,
  Typography,
  type InputProps
} from "@mutualzz/ui-web";
import type { AnyFieldApi } from "@tanstack/react-form";
import { type ChangeEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

interface ApiErrors {
  email?: string;
  globalName?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
  dateOfBirth?: string;
}

const MONTH_VALUES = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12"
] as const;

interface DateOfBirthSelectsProps {
  onChange: (value: string) => void;
}

export const DateOfBirthSelects = ({ onChange }: DateOfBirthSelectsProps) => {
  const { t } = useTranslation("auth");
  const [dateParts, setDateParts] = useState({
    month: "",
    day: "",
    year: ""
  });

  useEffect(() => {
    onChange(`${dateParts.year}-${dateParts.month}-${dateParts.day}`);
  }, [dateParts]);

  const handleMonth = (month: string | number | (string | number)[]) => {
    setDateParts((previous) => ({ ...previous, month: String(month) }));
  };

  const handleDay = (event: ChangeEvent<HTMLInputElement>) => {
    setDateParts((previous) => ({ ...previous, day: event.target.value }));
  };

  const handleYear = (event: ChangeEvent<HTMLInputElement>) => {
    setDateParts((previous) => ({ ...previous, year: event.target.value }));
  };

  return (
    <Stack spacing={3} direction="row" width="100%">
      <Select
        color="neutral"
        variant="outlined"
        placeholder={t("dob.selectMonth")}
        onValueChange={handleMonth}
        size={{ xs: "md", sm: "lg" }}
      >
        {MONTH_VALUES.map((value) => (
          <Option key={value} value={value}>
            {t(`dob.months.${value}`)}
          </Option>
        ))}
      </Select>
      <Input
        type="number"
        size={{ xs: "md", sm: "lg" }}
        placeholder={t("dob.day")}
        min={1}
        max={31}
        onChange={handleDay}
        fullWidth
      />
      <Input
        fullWidth
        type="number"
        size={{ xs: "md", sm: "lg" }}
        placeholder={t("dob.year")}
        onChange={handleYear}
        min={1900}
        max={2100}
      />
    </Stack>
  );
};

export const DOBInput = ({
  apiErrors,
  field,
  label,
  ...props
}: InputProps & {
  field: AnyFieldApi;
  label: string;
  apiErrors: ApiErrors;
}) => (
  <Stack direction="column" spacing={{ xs: 0.5, sm: 0.75, md: 1 }} width="100%">
    <Typography fontWeight={500} level="body-sm">
      {label}{" "}
      {props.required && (
        <Typography variant="plain" color="danger">
          *
        </Typography>
      )}
    </Typography>
    <DateOfBirthSelects onChange={field.handleChange} />
    {!field.state.meta.isValid && field.state.meta.isTouched && (
      <Typography variant="plain" color="danger" level="body-sm">
        {field.state.meta.errors[0].message}
      </Typography>
    )}
    {apiErrors[field.name as keyof ApiErrors] && (
      <Typography variant="plain" color="danger" level="body-sm">
        {apiErrors[field.name as keyof ApiErrors]}
      </Typography>
    )}
  </Stack>
);
