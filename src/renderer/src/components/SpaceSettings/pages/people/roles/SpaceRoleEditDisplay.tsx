import { MarkdownInput } from "@components/Markdown/MarkdownInput/MarkdownInput";
import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { Stack, Typography } from "@mutualzz/ui-web";
import type { Role } from "@stores/objects/Role";
import { useTranslation } from "react-i18next";
import type { RoleEditable } from "./roleEditable";
import { RoleNameStyleCard } from "./RoleNameStyleCard";
import { RoleIconPicker, type RoleIconChange } from "./RoleIconPicker";
import { RolePreview } from "./RolePreview";

interface Props {
  role: Role;
  changes: RoleEditable;
  iconChange: RoleIconChange | null;
  disabled: boolean;
  onChange: (changes: Partial<RoleEditable>) => void;
  onIconChange: (change: RoleIconChange | null) => void;
}

export const SpaceRoleEditDisplay = ({
  role,
  changes,
  iconChange,
  disabled,
  onChange,
  onIconChange
}: Props) => {
  const { t } = useTranslation("space");

  return (
    <Stack direction="column" spacing={4}>
      <RolePreview role={role} changes={changes} iconChange={iconChange} />
      <SettingsSection>
        <Stack direction="column" spacing={1.25}>
          <Typography fontWeight={500} level={{ xs: "body-sm", sm: "body-md" }}>
            {t("roles.display.roleName")}
          </Typography>
          <MarkdownInput
            singleLine
            labelFormatting
            styleFormatting={false}
            mentions={false}
            gifPicker={false}
            stickerPicker={false}
            timestampPicker={false}
            disabled={disabled}
            value={changes.name}
            onChange={(name) => onChange({ name })}
          />
        </Stack>
        <SettingsToggleRow
          title={t("roles.display.hoist")}
          checked={changes.hoist}
          disabled={disabled}
          onChange={(hoist) => onChange({ hoist })}
        />
        <SettingsToggleRow
          title={t("roles.display.mentionable")}
          description={t("roles.display.mentionableHint")}
          checked={changes.mentionable}
          disabled={disabled}
          onChange={(mentionable) => onChange({ mentionable })}
        />
      </SettingsSection>
      <RoleNameStyleCard
        changes={changes}
        disabled={disabled}
        onChange={onChange}
      />
      <RoleIconPicker
        role={role}
        change={iconChange}
        disabled={disabled}
        onChange={onIconChange}
      />
    </Stack>
  );
};
