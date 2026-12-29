import { Checkbox, Stack, Typography } from "@mutualzz/ui-web";

interface Props {
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export const CheckboxRow = ({
  title,
  description,
  checked,
  disabled,
  onChange
}: Props) => (
  <Checkbox
    checked={checked}
    disabled={disabled}
    onChange={(event) => onChange(event.target.checked)}
    label={
      <Stack direction="column">
        <Typography level="body-md" fontWeight={600}>
          {title}
        </Typography>
        <Typography level="body-sm" textColor="muted">
          {description}
        </Typography>
      </Stack>
    }
  />
);
