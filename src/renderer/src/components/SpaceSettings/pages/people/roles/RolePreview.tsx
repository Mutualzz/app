import { roleIconSource } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { UserAvatar } from "@components/User/UserAvatar";
import { nameClipCss, UserDisplayName } from "@components/User/UserDisplayName";
import { useAppStore } from "@hooks/useStores";
import type { ColorLike } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { Role } from "@stores/objects/Role";
import { useTranslation } from "react-i18next";
import type { RoleIconChange } from "./RoleIconPicker";
import type { RoleEditable } from "./roleEditable";

interface Props {
  role: Role;
  changes: RoleEditable;
  iconChange: RoleIconChange | null;
}

const truncated = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap"
} as const;

export const RolePreview = observer(({ role, changes, iconChange }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const account = app.account;

  if (!account) return null;

  const iconSource = (() => {
    if (!iconChange) return roleIconSource(role);
    if (iconChange.type === "remove") return null;
    return iconChange.previewUrl;
  })();

  const name = (
    <Stack direction="row" alignItems="center" spacing={0.75} minWidth={0}>
      <Typography
        level="label-sm"
        textColor={changes.color as ColorLike}
        css={{ ...truncated, ...nameClipCss }}
      >
        <UserDisplayName
          userId={account.id}
          nameStyle={{
            color: changes.gradient ?? changes.color,
            effect: changes.effect,
            effectColor: changes.effectColor
          }}
          fallbackColor={changes.color}
        >
          {account.displayName}
        </UserDisplayName>
      </Typography>
      {iconSource && (
        <img
          src={iconSource}
          alt=""
          draggable={false}
          css={{
            width: "1.25em",
            height: "1.25em",
            objectFit: "contain",
            flexShrink: 0
          }}
        />
      )}
    </Stack>
  );

  return (
    <SettingsCard title={t("roles.preview.title")}>
      <Stack direction="row" spacing={6}>
        <Stack direction="column" flex={1} minWidth={0} spacing={2}>
          <Typography level="body-xs" textColor="muted">
            {t("roles.preview.chat")}
          </Typography>
          <Stack direction="row" spacing={3} minWidth={0}>
            <UserAvatar user={account} size={40} disableContextMenu />
            <Stack direction="column" minWidth={0} spacing={0.5}>
              {name}
              <Typography level="body-sm">
                {t("roles.preview.message")}
              </Typography>
            </Stack>
          </Stack>
        </Stack>
        <Stack direction="column" flex={1} minWidth={0} spacing={2}>
          <Typography level="body-xs" textColor="muted">
            {t("roles.preview.memberList")}
          </Typography>
          <Typography level="label-xs" css={truncated}>
            {changes.hoist ? (
              <RoleName name={changes.name} spaceId={role.spaceId} />
            ) : (
              t("roles.preview.online")
            )}
            {" - 1"}
          </Typography>
          <Stack direction="row" alignItems="center" spacing={2} minWidth={0}>
            <UserAvatar user={account} size={32} badge disableContextMenu />
            {name}
          </Stack>
        </Stack>
      </Stack>
    </SettingsCard>
  );
});
