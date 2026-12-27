import {
  MarkdownInput,
  type MarkdownInputHandle
} from "@components/Markdown/MarkdownInput/MarkdownInput";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { type Ref } from "react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  minHeight?: number;
  ref?: Ref<MarkdownInputHandle>;
}

export const ProfileMarkdownField = ({
  value,
  onChange,
  placeholder,
  maxLength,
  minHeight = 24,
  ref
}: Props) => {
  const { theme } = useTheme();

  const handleChange = (next: string) => {
    if (maxLength != null && next.length > maxLength) return;
    onChange(next);
  };

  return (
    <Stack direction="column" spacing={0.5}>
      <MarkdownInput
        ref={ref}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        gifPicker={false}
        timestampPicker={false}
        stickerPicker={false}
        mentions={false}
        minHeight={theme.spacing(minHeight)}
      />
      {maxLength != null && (
        <Typography level="body-xs" css={{ opacity: 0.5, textAlign: "right" }}>
          {value.length}/{maxLength}
        </Typography>
      )}
    </Stack>
  );
};
