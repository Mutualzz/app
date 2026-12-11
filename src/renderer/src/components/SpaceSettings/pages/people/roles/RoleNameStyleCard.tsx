import { ProfileNameStylePanel } from "@components/Profile/editor/ProfileNameStylePanel";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { SettingsToggleRow } from "@components/UserSettings/SettingsField";
import type { APIDisplayNameStyle } from "@mutualzz/types";
import {
  type ColorLike,
  extractColors,
  formatColor,
  isValidGradient
} from "@mutualzz/ui-core";
import { useTranslation } from "react-i18next";
import type { RoleEditable } from "./roleEditable";

export const DEFAULT_ROLE_COLOR = "#99aab5";

interface Props {
  changes: RoleEditable;
  disabled: boolean;
  onChange: (changes: Partial<RoleEditable>) => void;
}

const solidColorOf = (color: string) => {
  if (!isValidGradient(color)) return color;
  const firstStop = extractColors(color as ColorLike)?.[0];
  return firstStop
    ? String(formatColor(firstStop, { format: "hex" }))
    : DEFAULT_ROLE_COLOR;
};

export const RoleNameStyleCard = ({ changes, disabled, onChange }: Props) => {
  const { t } = useTranslation("space");

  const value: APIDisplayNameStyle = {
    color: changes.gradient ?? changes.color,
    effect: changes.effect,
    effectColor: changes.effectColor
  };

  const handleChange = (style: APIDisplayNameStyle | null) => {
    const color = style?.color ?? DEFAULT_ROLE_COLOR;
    const isGradient = isValidGradient(color);

    onChange({
      color: solidColorOf(color),
      gradient: isGradient ? color : null,
      effect: style?.effect ?? null,
      effectColor: style?.effectColor ?? null
    });
  };

  return (
    <SettingsCard
      title={t("roles.display.nameStyle")}
      description={t("roles.display.nameStyleHint")}
    >
      <ProfileNameStylePanel
        value={value}
        onChange={handleChange}
        showFont={false}
        disabled={disabled}
      />
      <SettingsToggleRow
        title={t("roles.display.overrideMemberStyle")}
        description={t("roles.display.overrideMemberStyleHint")}
        checked={changes.overrideMemberStyle}
        disabled={disabled}
        onChange={(overrideMemberStyle) => onChange({ overrideMemberStyle })}
      />
    </SettingsCard>
  );
};
