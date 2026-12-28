import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { PermissionEditorControls } from "@components/Permissions/PermissionEditorControls";
import { scrollToPermissionCategory } from "@components/Permissions/permissionEditor.utils";
import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import {
  BitField,
  type PermissionFlag,
  permissionFlags
} from "@mutualzz/bitfield";
import {
  filterPermissionGroups,
  type PermissionGroupDef
} from "@mutualzz/client";
import { spacePermissionGroups } from "@mutualzz/i18n";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { RoleEditable } from "./roleEditable";

interface Props {
  changes: Pick<RoleEditable, "allow">;
  disabled: boolean;
  onChange: (changes: Pick<RoleEditable, "allow">) => void;
}

const CONTROLS_HEIGHT = 80;

export const SpaceRoleEditPermissions = observer(
  ({ changes, disabled, onChange }: Props) => {
    const { t } = useTranslation("space");
    const app = useAppStore();
    const rootRef = useRef<HTMLDivElement>(null);
    const [search, setSearch] = useState("");

    const permissions = BitField.fromString(
      permissionFlags,
      (changes.allow ?? 0n).toString()
    );

    const groups = useMemo(
      (): PermissionGroupDef<PermissionFlag>[] =>
        spacePermissionGroups.map((group) => ({
          id: group.id,
          title: t(group.titleKey),
          items: group.items.map((item) => {
            const flag = item.flag as PermissionFlag;

            return {
              flag,
              label: t(item.labelKey),
              description:
                flag === "Administrator" ? (
                  <Typography level="body-sm" textColor="muted">
                    {t(
                      "roles.permissions.flags.Administrator.descriptionBefore"
                    )}{" "}
                    <Typography
                      level="body-sm"
                      color="danger"
                      variant="plain"
                      fontWeight="bold"
                    >
                      {t(
                        "roles.permissions.flags.Administrator.descriptionDanger"
                      )}
                    </Typography>
                    .
                  </Typography>
                ) : (
                  t(item.descriptionKey)
                )
            };
          })
        })),
      [t]
    );

    const visibleGroups = filterPermissionGroups(groups, search);

    const togglePermission = (flag: PermissionFlag) => {
      const next = permissions.has(flag)
        ? permissions.remove(flag)
        : permissions.add(flag);
      onChange({ allow: next.bits });
    };

    const handleCategoryJump = (categoryId: string) => {
      setSearch("");
      setTimeout(
        () => scrollToPermissionCategory(rootRef.current, categoryId),
        0
      );
    };

    return (
      <Stack ref={rootRef} direction="column" spacing={5}>
        <Paper
          variant="elevation"
          elevation={app.settings?.preferEmbossed ? 5 : 3}
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={3}
          borderRadius={12}
          py={2}
          px={3}
          css={{ position: "sticky", top: 0, zIndex: 2 }}
        >
          <PermissionEditorControls
            search={search}
            onSearchChange={setSearch}
            categories={groups.map(({ id, title }) => ({ id, title }))}
            onCategoryJump={handleCategoryJump}
          />
          <Button
            color="danger"
            size="sm"
            variant="soft"
            disabled={disabled || permissions.toArray().length === 0}
            onClick={() => onChange({ allow: 0n })}
            css={{ flexShrink: 0 }}
          >
            {t("roles.permissions.clear")}
          </Button>
        </Paper>

        {visibleGroups.length === 0 && (
          <Typography textColor="muted" textAlign="center" py={4}>
            {t("roles.permissions.emptySearch")}
          </Typography>
        )}

        {visibleGroups.map((group) => (
          <div
            key={group.id}
            data-permission-category={group.id}
            css={{ scrollMarginTop: CONTROLS_HEIGHT }}
          >
            <SettingsSection title={group.title}>
              {group.items.map((item) => (
                <SettingsToggleRow
                  key={item.flag}
                  title={String(item.label)}
                  description={item.description}
                  checked={permissions.has(item.flag)}
                  disabled={disabled}
                  onChange={() => togglePermission(item.flag)}
                />
              ))}
            </SettingsSection>
          </div>
        ))}
      </Stack>
    );
  }
);
