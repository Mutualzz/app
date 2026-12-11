import { RoleIcon } from "@components/Role/RoleIcon";
import { RoleName } from "@components/Role/RoleName";
import {
  findMemberForUser,
  getMemberRoles
} from "@components/Profile/shared/profileBlockData.utils";
import {
  ProfileBlockBackgroundFill,
  profileBlockSurfaceCss
} from "@components/Profile/shared/ProfileBlockBackgroundFill";
import { useAppStore } from "@hooks/useStores";
import type { ProfileRolesBlock } from "@mutualzz/types";
import type { Snowflake } from "@mutualzz/types";
import {
  resolveProfileBlockCornerRadius,
  type ColorLike
} from "@mutualzz/ui-core";
import { Box, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { ShieldCheckIcon } from "@phosphor-icons/react";
import { Paper } from "@renderer/components/Paper";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  block: ProfileRolesBlock;
  userId: Snowflake;
}

export const ProfileRolesBlockView = observer(({ block, userId }: Props) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const member = findMemberForUser(app, userId);
  const roles = getMemberRoles(member, block.maxRoles ?? 6);
  const cornerRadius = resolveProfileBlockCornerRadius(block, "desktop");

  return (
    <Paper
      direction="column"
      spacing={1.25}
      width="100%"
      height="100%"
      p={1.75}
      borderRadius={cornerRadius}
      overflow="auto"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      css={profileBlockSurfaceCss}
    >
      <ProfileBlockBackgroundFill backgroundColor={block.backgroundColor} />
      <Stack direction="row" spacing={1} alignItems="center">
        <ShieldCheckIcon size={18} weight="fill" />
        <Typography
          level="body-sm"
          fontWeight={700}
          css={{ fontSize: "var(--pcf-sm)" }}
        >
          {t("profile.blocks.roles")}
        </Typography>
      </Stack>

      {roles.length === 0 ? (
        <Typography
          level="body-sm"
          css={{ opacity: 0.6, fontSize: "var(--pcf-sm)" }}
        >
          {member
            ? t("profile.blocks.noRolesToShow")
            : t("profile.blocks.rolesNeedSharedSpace")}
        </Typography>
      ) : (
        <Stack direction="row" spacing={0.75} flexWrap="wrap">
          {roles.map((role) => (
            <Box
              key={role.id}
              px={1}
              py={0.5}
              borderRadius={999}
              css={{
                background: "rgba(255,255,255,0.08)",
                border: `1px solid ${role.color ?? "rgba(255,255,255,0.14)"}`,
                color: role.color ?? "inherit",
                display: "flex",
                alignItems: "center",
                gap: theme.spacing(0.5)
              }}
            >
              <RoleIcon role={role} respectSetting={false} size="1.2em" />
              <Typography
                level="body-xs"
                fontWeight={600}
                css={{ fontSize: "var(--pcf-xs)" }}
              >
                <RoleName
                  name={role.name}
                  spaceId={role.spaceId}
                  textColor={role.color as ColorLike}
                />
              </Typography>
            </Box>
          ))}
        </Stack>
      )}
    </Paper>
  );
});
