import { Tooltip } from "@mutualzz/ui-web";
import type { ReactElement } from "react";

const TOOLTIP_ELEVATION = 2;

export function OverlayTooltip({
  label,
  children
}: {
  label: string | undefined;
  children: ReactElement;
}) {
  if (!label) return children;
  return (
    <Tooltip content={label} placement="bottom" elevation={TOOLTIP_ELEVATION}>
      {children}
    </Tooltip>
  );
}
