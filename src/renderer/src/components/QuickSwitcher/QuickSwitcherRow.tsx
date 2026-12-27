import { ChannelName } from "@components/Channel/ChannelName";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { DMGroupAvatar } from "@components/DMChannel/DMGroupAvatar";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { UserAvatar } from "@components/User/UserAvatar";
import { nameClipCss, UserDisplayName } from "@components/User/UserDisplayName";
import { useAppStore } from "@hooks/useStores";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import { Avatar, Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import type { QuickSwitcherResult, UserResult } from "./quickSwitcherResults";

const AVATAR_SIZE = 36;

interface Props {
  id: string;
  result: QuickSwitcherResult;
  selected: boolean;
  onSelect: () => void;
  onChoose: () => void;
}

const ResultIcon = observer(({ result }: { result: QuickSwitcherResult }) => {
  if (result.kind === "user")
    return (
      <UserAvatar
        user={result.user}
        size={AVATAR_SIZE}
        badge
        showOffline
        disableContextMenu
      />
    );

  const { channel } = result;

  if (channel.isGroupDM)
    return channel.iconUrl ? (
      <Avatar
        src={channel.iconUrl}
        size={AVATAR_SIZE}
        shape={channel.flags.has("RoundedIcon") ? "circle" : "square"}
      />
    ) : (
      <DMGroupAvatar users={channel.dmRecipientsList} size={AVATAR_SIZE} />
    );

  return (
    <Stack
      width={AVATAR_SIZE}
      height={AVATAR_SIZE}
      alignItems="center"
      justifyContent="center"
      flexShrink={0}
      css={{
        borderRadius: 10,
        backgroundColor: mixTransparent(typographyColorVar("primary"), 8)
      }}
    >
      <ChannelEntityIcon channel={channel} size={18} />
    </Stack>
  );
});

export const QuickSwitcherRow = observer(
  ({ id, result, selected, onSelect, onChoose }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("common");
    const channel = result.channel;
    const readState = channel ? app.readStates.get(channel.id) : undefined;
    const isUnread = readState?.isUnread ?? false;

    const getRelationLabel = ({ relation, mutualSpaces }: UserResult) => {
      if (relation === "none") return null;
      if (relation === "mutual")
        return t("quickSwitcher.mutualSpaces", { count: mutualSpaces });
      return t(`quickSwitcher.relations.${relation}`);
    };

    const subtitle = (() => {
      if (result.kind === "user")
        return [result.nickname, `@${result.user.username}`]
          .filter(Boolean)
          .join(" · ");
      return result.channel.isGroupDM
        ? t("quickSwitcher.groupDm")
        : (result.channel.space?.name ?? null);
    })();

    const relationLabel =
      result.kind === "user" ? getRelationLabel(result) : null;

    return (
      <Stack
        id={id}
        role="option"
        aria-selected={selected}
        direction="row"
        alignItems="center"
        spacing={1.5}
        px={1.5}
        py={1}
        css={{
          borderRadius: 10,
          cursor: "pointer",
          backgroundColor: selected
            ? mixTransparent(typographyColorVar("primary"), 10)
            : "transparent"
        }}
        onMouseMove={onSelect}
        onMouseDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          onChoose();
        }}
      >
        <ResultIcon result={result} />
        <Stack direction="column" flex={1} minWidth={0}>
          <Typography
            level="body-sm"
            fontWeight={isUnread ? 700 : 600}
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
            css={nameClipCss}
          >
            {result.kind === "user" ? (
              <UserDisplayName
                userId={result.user.id}
                nameStyle={result.user.displayNameStyle}
              >
                {result.user.displayName}
              </UserDisplayName>
            ) : (
              ((result.channel.space ? (
                <ChannelName
                  name={result.channel.name}
                  spaceId={result.channel.spaceId}
                />
              ) : null) ??
              result.channel.searchableName ??
              t("quickSwitcher.unknown"))
            )}
          </Typography>
          {subtitle && (
            <Typography
              level="body-xs"
              textColor="muted"
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {subtitle}
            </Typography>
          )}
        </Stack>
        {relationLabel && (
          <Typography level="body-xs" textColor="muted" whiteSpace="nowrap">
            {relationLabel}
          </Typography>
        )}
        <UnreadIndicator
          mentionCount={readState?.displayMentionCount ?? 0}
          unread={isUnread}
        />
      </Stack>
    );
  }
);
