import { observer } from "mobx-react-lite";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import {
  Checkbox,
  InputDefault,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { dynamicElevation } from "@mutualzz/ui-core";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { type ChangeEvent, useEffect, useState } from "react";
import { Button } from "@components/Button";
import { UserAvatar } from "@components/User/UserAvatar";
import { useModal } from "@contexts/Modal.context";
import { useMutation } from "@tanstack/react-query";
import type { Channel } from "@stores/objects/Channel";
import type { Snowflake } from "@mutualzz/types";
import { useTranslation } from "react-i18next";

interface Props {
  channel: Channel;
}

export const GroupDMAddRecipientModal = observer(({ channel }: Props) => {
  const { t } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const { t: tSpace } = useTranslation("space");
  const app = useAppStore();
  const { theme } = useTheme();
  const { closeModal } = useModal();

  const [search, setSearch] = useState<string | null>(null);
  const [selected, setSelected] = useState<Snowflake | null>(null);

  useEffect(() => {
    app.searchMutualMembers(search ?? "");
  }, [app, search]);

  const { mutate: addRecipient, isPending } = useMutation({
    mutationKey: ["add-group-dm-recipient", channel.id, selected],
    mutationFn: () => {
      if (!selected) throw new Error("No recipient selected");
      return app.channels.addGroupDMRecipient(channel.id, selected);
    },
    onSuccess: () => closeModal()
  });

  const existingIds = new Set(channel.recipientIds ?? []);
  const currentCount = channel.recipientIds?.length ?? 0;
  const maxCount = 10;
  const isFull = currentCount >= maxCount;
  const spotsRemaining = maxCount - currentCount;

  const query = search?.trim().toLowerCase() ?? "";

  const suggestions = app
    .getSuggestedGroupDMRecipients()
    .filter((user) => !existingIds.has(user.id))
    .filter(
      (user) =>
        user.displayName.toLowerCase().includes(query) ||
        user.username.toLowerCase().includes(query)
    );

  const toggleSelected = (userId: Snowflake) =>
    setSelected((previous) => (previous === userId ? null : userId));

  const onChangeSearch = (e: ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value.trim().length === 0 ? null : e.target.value);
  };

  return (
    <Paper
      surfaceRole="modal"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      borderRadius={12}
      direction="column"
      justifyContent="space-between"
      height={isFull ? undefined : "75vh"}
      width="25vw"
      minWidth="22rem"
    >
      <Stack p={5} direction="column" spacing={2.5} flex={1} minHeight={0}>
        <Stack direction="column" spacing={0.5}>
          <Typography fontWeight="bold" level="body-lg">
            {t("header.dm.addToGroup")}
          </Typography>
          {isFull ? (
            <Typography level="body-sm" color="danger" variant="plain">
              {t("groupDm.groupFullCount", {
                current: currentCount,
                max: maxCount
              })}
            </Typography>
          ) : (
            <Typography level="body-sm" textColor="secondary">
              {t("groupDm.spotsRemaining", { count: spotsRemaining })}
            </Typography>
          )}
        </Stack>

        {!isFull && (
          <>
            <InputDefault
              placeholder={tSpace("invites.modal.searchFriends")}
              value={search || ""}
              onChange={onChangeSearch}
              startDecorator={<MagnifyingGlassIcon />}
            />
            <Stack
              direction="column"
              spacing={0.5}
              flex={1}
              minHeight={0}
              pr={1}
              overflow="auto"
            >
              {suggestions.length === 0 && (
                <Typography level="body-sm" textColor="secondary">
                  {search
                    ? tSpace("invites.modal.noResults")
                    : t("groupDm.noFriendsToAdd")}
                </Typography>
              )}
              {suggestions.map((user) => {
                const isSelected = selected === user.id;

                return (
                  <Stack
                    key={user.id}
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    flexShrink={0}
                    p={2}
                    borderRadius={8}
                    onClick={() => toggleSelected(user.id)}
                    css={{
                      cursor: "pointer",
                      background: isSelected
                        ? dynamicElevation(theme.colors.surface, 6)
                        : undefined,
                      "&:hover": {
                        background: dynamicElevation(theme.colors.surface, 6)
                      }
                    }}
                  >
                    <Stack direction="row" alignItems="center" spacing={2.5}>
                      <UserAvatar size={36} user={user} />
                      <Stack direction="column" spacing={0.25}>
                        <Typography fontWeight={500}>
                          {user.displayName}
                        </Typography>
                        <Typography level="body-xs" textColor="secondary">
                          @{user.username}
                        </Typography>
                      </Stack>
                    </Stack>
                    <Checkbox
                      checked={isSelected}
                      onClick={(event) => event.stopPropagation()}
                      onChange={() => toggleSelected(user.id)}
                      size="lg"
                    />
                  </Stack>
                );
              })}
            </Stack>
          </>
        )}
      </Stack>

      <Paper
        p={5}
        borderBottom="0 !important"
        borderLeft="0 !important"
        borderRight="0 !important"
        elevation={app.settings?.preferEmbossed ? 5 : 3}
        direction="row"
        flexShrink={0}
        spacing={2.5}
      >
        <Button
          size="lg"
          onClick={() => closeModal()}
          expand
          color="neutral"
          disabled={isPending}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          expand
          size="lg"
          disabled={!selected || isPending || isFull}
          onClick={() => addRecipient()}
          color="primary"
        >
          {t("header.dm.addToGroup")}
        </Button>
      </Paper>
    </Paper>
  );
});
