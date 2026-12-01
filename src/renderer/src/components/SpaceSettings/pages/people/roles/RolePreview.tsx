import { SettingsCard } from "@components/Settings/SettingsCard";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import type { ColorLike } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import type { RoleEditable } from "./roleEditable";

interface Props {
  changes: RoleEditable;
}

const truncated = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap"
} as const;

export const RolePreview = observer(({ changes }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const account = app.account;

  if (!account) return null;

  const groupName = changes.hoist ? changes.name : t("roles.preview.online");
  const name = (
    <Typography
      level="label-sm"
      textColor={changes.color as ColorLike}
      css={truncated}
    >
      {account.displayName}
    </Typography>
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
            {`${groupName} - 1`}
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
