import { SettingsCard } from "@components/Settings/SettingsCard";
import {
  BitField,
  type PermissionFlag,
  permissionFlags
} from "@mutualzz/bitfield";
import { spacePermissionGroups } from "@mutualzz/i18n";
import { Checkbox, Typography } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";

interface Props {
  title: string;
  description?: string;
  permissions: bigint;
  disabled?: boolean;
  onChange: (permissions: bigint) => void;
}

export const BotPermissionPicker = ({
  title,
  description,
  permissions,
  disabled,
  onChange
}: Props) => {
  const { t } = useTranslation("space");
  const selected = BitField.fromBits(permissionFlags, permissions);

  const setFlag = (flag: PermissionFlag, enabled: boolean) =>
    onChange(
      BitField.fromBits(permissionFlags, permissions).set(flag, enabled).bits
    );

  return (
    <SettingsCard title={title} description={description} spacing={4}>
      {spacePermissionGroups.map((group) => (
        <div key={group.id} role="group" aria-label={t(group.titleKey)}>
          <Typography level="body-sm" fontWeight="bold" textColor="secondary">
            {t(group.titleKey)}
          </Typography>
          <div
            css={(theme) => ({
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
              gap: theme.spacing(2),
              paddingTop: theme.spacing(2)
            })}
          >
            {group.items.map((item) => {
              const flag = item.flag as PermissionFlag;

              return (
                <Checkbox
                  key={flag}
                  label={t(item.labelKey)}
                  checked={selected.has(flag)}
                  disabled={disabled}
                  onChange={(event) => setFlag(flag, event.target.checked)}
                />
              );
            })}
          </div>
        </div>
      ))}
    </SettingsCard>
  );
};
