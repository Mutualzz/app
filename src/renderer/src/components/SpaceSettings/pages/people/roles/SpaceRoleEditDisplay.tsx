import { InputWithLabel } from "@components/InputWithLabel";
import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { Stack } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";
import type { RoleEditable } from "./roleEditable";
import { RolePreview } from "./RolePreview";

interface Props {
  changes: RoleEditable;
  disabled: boolean;
  onChange: (changes: Partial<RoleEditable>) => void;
}

export const SpaceRoleEditDisplay = ({
  changes,
  disabled,
  onChange
}: Props) => {
  const { t } = useTranslation("space");

  return (
    <Stack direction="column" spacing={4}>
      <RolePreview changes={changes} />
      <SettingsSection>
        <InputWithLabel
          name="name"
          label={t("roles.display.roleName")}
          required
          type="text"
          disabled={disabled}
          value={changes.name}
          onChange={(event) => onChange({ name: event.target.value })}
        />
        <InputWithLabel
          name="color"
          label={t("roles.display.roleColor")}
          type="color"
          disabled={disabled}
          value={changes.color}
          onChangeResult={({ hex }) =>
            onChange({ color: hex?.startsWith("#") ? hex : `#${hex}` })
          }
        />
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
    </Stack>
  );
};
