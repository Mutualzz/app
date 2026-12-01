import { Stack, Typography } from "@mutualzz/ui-web";
import { CheckCircleIcon, CircleIcon } from "@phosphor-icons/react";
import { isElectron } from "@utils/index";
import { useState } from "react";

export const ChecklistItem = ({
  done,
  label,
  onPress
}: {
  done: boolean;
  label: string;
  onPress?: () => void;
}) => (
  <Stack
    direction="row"
    spacing={1}
    alignItems="center"
    css={onPress && !done ? { cursor: "pointer" } : undefined}
    onClick={done ? undefined : onPress}
  >
    {done ? (
      <CheckCircleIcon weight="fill" size={18} />
    ) : (
      <CircleIcon size={18} />
    )}
    <Typography
      level="body-sm"
      textColor={done ? undefined : "muted"}
      fontWeight={done ? "bold" : undefined}
    >
      {label}
    </Typography>
  </Stack>
);

export const useCopyFeedback = <TKind extends string>() => {
  const [copied, setCopied] = useState<TKind | null>(null);

  const copyText = async (text: string, kind: TKind) => {
    if (isElectron) await window.api.clipboard.write(text);
    else await navigator.clipboard.writeText(text);
    setCopied(kind);
    setTimeout(() => setCopied(null), 2000);
  };

  return { copied, copyText };
};
