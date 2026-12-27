import { ContextItem } from "@components/ContextItem";
import { useAppStore } from "@hooks/useStores";
import { ChannelType } from "@mutualzz/types";
import { ListMagnifyingGlassIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { useMenu } from "@contexts/ContextMenu.context";
import { ContextCheckboxItem } from "./ContextCheckboxItem";

export const ChannelFollowItem = observer(
  ({ space, channel }: { space: Space; channel: Channel }) => {
    const app = useAppStore();
    const { t } = useTranslation("space");
    const followed =
      !app.channelFollows.hidesUnfollowed(space.id) ||
      app.channelFollows.isFollowed(space.id, channel);

    return (
      <ContextCheckboxItem
        checked={followed}
        onChange={(value) =>
          app.channelFollows
            .setFollowed(space.id, channel, value)
            .catch(() => toast.error(t("browseChannels.saveFailed")))
        }
      >
        {channel.type === ChannelType.Category
          ? t("browseChannels.followCategory")
          : t("browseChannels.follow")}
      </ContextCheckboxItem>
    );
  }
);

export const ShowAllChannelsItems = observer(({ space }: { space: Space }) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const navigate = useNavigate();
  const { clearMenu } = useMenu();

  return (
    <>
      <ContextCheckboxItem
        checked={!app.channelFollows.hidesUnfollowed(space.id)}
        onChange={(value) =>
          app.channelFollows
            .setShowAll(space.id, value)
            .catch(() => toast.error(t("browseChannels.saveFailed")))
        }
      >
        {t("browseChannels.showAll")}
      </ContextCheckboxItem>
      <ContextItem
        onClick={() => {
          clearMenu();
          navigate({
            to: "/spaces/$spaceId/browse",
            params: { spaceId: space.id }
          });
        }}
        endDecorator={<ListMagnifyingGlassIcon weight="bold" />}
      >
        {t("browseChannels.title")}
      </ContextItem>
    </>
  );
});
