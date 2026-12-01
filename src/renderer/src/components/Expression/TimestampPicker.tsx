import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { isLineInsideCodeBlock } from "@components/Markdown/MarkdownInput/codeBlockDecorations";
import { insertTextPill } from "@components/Markdown/MarkdownInput/plugins/withMentions";
import { Timestamp } from "@components/Markdown/components/Timestamp";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { toDatetimeLocalValue } from "@mutualzz/client";
import {
  type IconButtonProps,
  Input,
  Popover,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import { ClockIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ReactEditor, useSlateStatic } from "slate-react";

const FORMATS = [
  { style: "f", labelKey: "composer.timestamp.dateTime" },
  { style: "t", labelKey: "composer.timestamp.time" },
  { style: "D", labelKey: "composer.timestamp.date" },
  { style: "R", labelKey: "composer.timestamp.countdown" }
] as const;

type PickerStyle = (typeof FORMATS)[number]["style"];

interface ContentProps {
  onInsert: (raw: string) => void;
}

const TimestampPickerContent = ({ onInsert }: ContentProps) => {
  const { t } = useTranslation("chat");
  const [value, setValue] = useState(() => toDatetimeLocalValue(new Date()));
  const [style, setStyle] = useState<PickerStyle>("f");

  const time = new Date(value).getTime();
  const raw = Number.isNaN(time)
    ? null
    : `<t:${Math.floor(time / 1000)}:${style}>`;

  return (
    <Stack direction="column" spacing={2} css={{ width: 320 }}>
      <Input
        type="datetime-local"
        fullWidth
        value={value}
        onChange={setValue}
        aria-label={t("scheduledMessages.pickDateTime")}
      />

      <Stack direction="row" spacing={0.75} flexWrap="wrap">
        {FORMATS.map((format) => (
          <Button
            key={format.style}
            size="sm"
            variant={style === format.style ? "solid" : "soft"}
            color={style === format.style ? "primary" : "neutral"}
            aria-pressed={style === format.style}
            onClick={() => setStyle(format.style)}
          >
            {t(format.labelKey)}
          </Button>
        ))}
      </Stack>

      <Stack direction="column" spacing={0.5}>
        <Typography level="label-sm" textColor="muted">
          {t("composer.timestamp.showsAs")}
        </Typography>
        <Typography level="body-sm">
          {raw ? <Timestamp raw={raw} /> : "—"}
        </Typography>
      </Stack>

      <Stack direction="row" justifyContent="flex-end">
        <Button
          variant="solid"
          color="primary"
          disabled={!raw}
          onClick={() => {
            if (raw) onInsert(raw);
          }}
        >
          {t("composer.timestamp.insert")}
        </Button>
      </Stack>
    </Stack>
  );
};

const TimestampTrigger = (props: IconButtonProps) => {
  const { t } = useTranslation("chat");

  return (
    <Tooltip content={t("composer.timestampPicker")} placement="top">
      <IconButton
        variant="plain"
        aria-label={t("composer.openTimestampPicker")}
        {...props}
      >
        <ClockIcon weight="fill" size={24} />
      </IconButton>
    </Tooltip>
  );
};

export const TimestampPicker = observer(() => {
  const app = useAppStore();
  const editor = useSlateStatic();
  const [isOpen, setIsOpen] = useState(false);

  const insertTimestamp = (raw: string) => {
    setIsOpen(false);

    ReactEditor.focus(editor);
    if (!editor.selection) editor.select(editor.end([]));

    const lineIndex = editor.selection?.anchor.path[0];
    if (isLineInsideCodeBlock(editor.children, lineIndex))
      editor.insertText(raw);
    else insertTextPill(editor, { type: "timestamp", raw });
  };

  return (
    <Popover
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      placement="top"
      align="end"
      color="neutral"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      css={{ padding: 12 }}
      trigger={<TimestampTrigger />}
    >
      <TimestampPickerContent onInsert={insertTimestamp} />
    </Popover>
  );
});
