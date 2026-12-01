import { Tooltip } from "@components/Tooltip";
import { useNow } from "@hooks/useNow";
import { parseTimestamp } from "@mutualzz/client";
import { formatColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-web";
import {
  formatAbsoluteTimestamp,
  formatRelativeTimestamp,
  getRelativeTimestampInterval
} from "@utils/formatTimestamp";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { type RenderElementProps } from "slate-react";

interface Props {
  raw: string;
  attributes?: RenderElementProps["attributes"];
  children?: ReactNode;
}

const RelativeTimestamp = ({
  seconds,
  locale
}: {
  seconds: number;
  locale: string;
}) => {
  const [intervalMs, setIntervalMs] = useState(() =>
    getRelativeTimestampInterval(seconds, Date.now())
  );
  const now = useNow(intervalMs);

  const nextIntervalMs = getRelativeTimestampInterval(seconds, now);
  if (nextIntervalMs !== intervalMs) setIntervalMs(nextIntervalMs);

  return formatRelativeTimestamp(seconds, now, locale);
};

export const Timestamp = ({ raw, attributes, children }: Props) => {
  const { theme } = useTheme();
  const { i18n } = useTranslation();
  const timestamp = parseTimestamp(raw);

  if (!timestamp)
    return (
      <span {...attributes}>
        {children}
        {raw}
      </span>
    );

  const { seconds, style } = timestamp;

  const pill = (
    <span
      {...attributes}
      contentEditable={attributes ? false : undefined}
      css={{
        background: formatColor(theme.typography.colors.muted, {
          alpha: 20,
          format: "hexa"
        }),
        borderRadius: 4,
        padding: "0 0.2em",
        ...(attributes && { userSelect: "none" })
      }}
    >
      {children}
      {style === "R" ? (
        <RelativeTimestamp seconds={seconds} locale={i18n.language} />
      ) : (
        formatAbsoluteTimestamp(seconds, style, i18n.language)
      )}
    </span>
  );

  if (attributes) return pill;

  return (
    <Tooltip
      content={formatAbsoluteTimestamp(seconds, "F", i18n.language)}
      placement="top"
    >
      {pill}
    </Tooltip>
  );
};
