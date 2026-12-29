import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { Paper } from "@components/Paper";
import { RoleName } from "@components/Role/RoleName";
import { UserAvatar } from "@components/User/UserAvatar";
import { useModal } from "@contexts/Modal.context";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import { InputDefault, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { ShieldIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export const ROLE_MEMBER_PICKER_ID = "role-member-picker";
const MEMBER_PICKER_PAGE_SIZE = 50;

export const RoleMemberPicker = observer(
  ({
    title,
    space,
    existing,
    onAdd
  }: {
    title: string;
    space: Space;
    existing: Set<string>;
    onAdd: (id: string, kind: "role" | "member") => void;
  }) => {
    const { theme } = useTheme();
    const { closeModal } = useModal();
    const { t } = useTranslation("space");
    const [search, setSearch] = useState("");
    const query = search.toLowerCase();

    useEffect(() => {
      space.members.requestSome(MEMBER_PICKER_PAGE_SIZE);
    }, [space]);

    useEffect(() => {
      space.members.search(search);
    }, [space, search]);

    const roles = space.roles.sorted.filter(
      (role) =>
        !existing.has(`r:${role.id}`) &&
        (query === "" ||
          markdownToPlainText(role.name).toLowerCase().includes(query))
    );

    const members = space.members.all.filter(
      (member) =>
        !existing.has(`u:${member.id}`) &&
        (query === "" ||
          member.displayName.toLowerCase().includes(query) ||
          member.user?.username.toLowerCase().includes(query))
    );

    const handleAdd = (id: string, kind: "role" | "member") => {
      onAdd(id, kind);
      closeModal(ROLE_MEMBER_PICKER_ID);
    };

    return (
      <Paper
        direction="column"
        elevation={5}
        width="28vw"
        maxWidth={380}
        borderRadius={10}
        spacing={2.5}
        p={4}
      >
        <Stack direction="column" spacing={0.5}>
          <Typography level="h5">{title}</Typography>
          <Typography level="body-sm" textColor="muted">
            {t("channels.permissions.selectTargetHint")}
          </Typography>
        </Stack>

        <InputDefault
          placeholder={t("channels.searchTargets")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          autoFocus
          type="text"
        />

        <Stack
          direction="column"
          spacing={0.75}
          css={{ maxHeight: 320, overflowY: "auto" }}
        >
          {roles.length > 0 && (
            <>
              <Typography level="body-xs" textColor="muted" px={1}>
                {t("channels.permissions.roles")}
              </Typography>
              {roles.map((role) => (
                <Stack
                  key={role.id}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                  px={1.5}
                  py={1.25}
                  borderRadius={6}
                  css={{
                    cursor: "pointer",
                    "&:hover": {
                      background: formatColor(
                        dynamicElevation(theme.colors.surface, 5),
                        { alpha: 60, format: "hexa" }
                      )
                    }
                  }}
                  onClick={() => handleAdd(role.id, "role")}
                >
                  <ShieldIcon weight="fill" size={13} color={role.color} />
                  <Typography level="body-sm">
                    <RoleName name={role.name} spaceId={space.id} />
                  </Typography>
                </Stack>
              ))}
            </>
          )}

          {members.length > 0 && (
            <>
              <Typography
                level="body-xs"
                textColor="muted"
                px={1}
                mt={roles.length ? 1 : 0}
              >
                {t("channels.permissions.members")}
              </Typography>
              {members.map((member) => (
                <Stack
                  key={member.id}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                  px={1.5}
                  py={1.25}
                  borderRadius={6}
                  css={{
                    cursor: "pointer",
                    "&:hover": {
                      background: formatColor(
                        dynamicElevation(theme.colors.surface, 5),
                        { alpha: 60, format: "hexa" }
                      )
                    }
                  }}
                  onClick={() => handleAdd(member.id, "member")}
                >
                  <UserAvatar user={member.user} size={18} disableContextMenu />
                  <Typography level="body-sm">{member.displayName}</Typography>
                  <Typography level="body-xs" textColor="muted">
                    {member.user?.username}
                  </Typography>
                </Stack>
              ))}
            </>
          )}

          {roles.length === 0 && members.length === 0 && (
            <Typography
              level="body-sm"
              textColor="muted"
              textAlign="center"
              py={2}
            >
              {t("channels.permissions.noResults")}
            </Typography>
          )}
        </Stack>
      </Paper>
    );
  }
);
