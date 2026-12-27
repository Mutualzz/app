import { ContextMenu } from "@components/ContextMenu";
import { ContextSubmenu } from "@components/ContextSubmenu";
import { SpaceSettingsModal } from "@components/SpaceSettings/SpaceSettingsModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Divider } from "@mutualzz/ui-web";
import { Invite } from "@stores/objects/Invite";
import type { Space } from "@stores/objects/Space";
import { buildSpaceUrl } from "@utils/appUrl";
import { copyText } from "@utils/copyText";
import { observer } from "mobx-react-lite";
import {
  Fragment,
  type Dispatch,
  type ReactNode,
  type SetStateAction
} from "react";
import { getSpaceSettingsCategories } from "@components/SpaceSettings/spaceSettingsCategories";
import { generateMenuIDs, useMenu } from "@contexts/ContextMenu.context";
import { useNavigate } from "@tanstack/react-router";
import { SpaceActionConfirm } from "@components/Modals/SpaceActionConfirm";
import { ContextItem } from "@components/ContextItem";
import { ShowAllChannelsItems } from "./ChannelFollowItems";
import { useOpenExternalLink } from "@components/Link";
import { ProfileLinkKindIcon } from "@components/Profile/shared/ProfileLinkKindIcon";
import { spaceLinkDisplays } from "@components/Space/spaceLinks";
import { ReportContentModal } from "@components/Modals/ReportContentModal";
import {
  ArrowRightIcon,
  DoorOpenIcon,
  FlagIcon,
  LinkIcon,
  PaperPlaneTiltIcon
} from "@phosphor-icons/react";
import { SpaceNotificationSettingsMenu } from "@components/Space/SpaceNotificationSettingsMenu";
import { SpaceInviteToSpaceModal } from "@components/Space/SpaceInviteToSpaceModal";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  space: Space;
  fromSidebar?: boolean;
  setMenuOpen?: Dispatch<SetStateAction<boolean>>;
}

export const SpaceContextMenu = observer(
  ({ space, fromSidebar, setMenuOpen }: Props) => {
    const app = useAppStore();
    const { openModal } = useModal();
    const { clearMenu } = useMenu();
    const navigate = useNavigate();
    const openLink = useOpenExternalLink();
    const { t } = useTranslation("chat");
    const { t: tSpace } = useTranslation("space");
    const { t: tSettingsTitle } = useTranslation();

    const settingsCategories = getSpaceSettingsCategories(
      space,
      app.account?.id ?? null
    );

    const openSettings = (redirectTo: string) =>
      openModal(
        `space-settings-${space.id}`,
        <SpaceSettingsModal space={space} redirectTo={redirectTo} />
      );

    const onVisibilityChange = (visible: boolean) => {
      setMenuOpen?.(visible);
    };

    const isOwner = space.ownerId === app.account?.id;
    const canInvite = space.members.me?.hasPermission("CreateInvites");

    const hasUnread = space.hasUnread();

    const copyUrl = async (url: string) => {
      await copyText(url);
      toast.success(tSpace("invites.copiedToClipboard"));
    };

    const copyVanityUrl = async () => {
      if (!space.activeVanityCode) return;
      await copyUrl(Invite.constructUrl(space.activeVanityCode));
    };

    const readGroup = fromSidebar && (
      <ContextItem onClick={() => space.markAsRead()} disabled={!hasUnread}>
        {t("contextMenu.markAsRead")}
      </ContextItem>
    );

    const memberGroup = (canInvite || space.members.me) && (
      <>
        {canInvite && (
          <ContextItem
            onClick={() =>
              openModal(
                `invite-to-space-${space.id}`,
                <SpaceInviteToSpaceModal space={space} />
              )
            }
            endDecorator={<PaperPlaneTiltIcon weight="fill" />}
          >
            {t("contextMenu.inviteToSpace")}
          </ContextItem>
        )}
        {space.members.me && (
          <ContextItem
            onClick={() => {
              clearMenu();
              navigate({ to: "/profile", search: { spaceId: space.id } });
            }}
          >
            {tSpace("spaceProfile.menuEdit")}
          </ContextItem>
        )}
      </>
    );

    const linkDisplays = spaceLinkDisplays(space.visibleLinks);
    const linksGroup = linkDisplays.length > 0 && (
      <ContextSubmenu
        label={tSpace("menu.links")}
        arrow={<ArrowRightIcon weight="fill" />}
      >
        {linkDisplays.map((display) => (
          <ContextItem
            key={display.url}
            onClick={() => openLink(new URL(display.url))}
            endDecorator={<ProfileLinkKindIcon kind={display.kind} />}
          >
            {display.label}
          </ContextItem>
        ))}
      </ContextSubmenu>
    );

    const settingsGroup = (
      <>
        <SpaceNotificationSettingsMenu space={space} />
        {settingsCategories.length > 0 && (
          <ContextSubmenu
            label={tSpace("menu.spaceSettings")}
            arrow={<ArrowRightIcon weight="fill" />}
            onClick={() => openSettings(settingsCategories[0].pages[0].id)}
          >
            {settingsCategories.map((category) => (
              <ContextSubmenu
                key={category.id}
                label={category.titleKey && tSettingsTitle(category.titleKey)}
                arrow={<ArrowRightIcon weight="fill" />}
                elevation={app.settings?.preferEmbossed ? 5 : 1}
                onClick={() => openSettings(category.pages[0].id)}
              >
                {category.pages.map((page) => (
                  <ContextItem
                    id={`space-settings-${page.id}-${space.id}`}
                    key={page.id}
                    onClick={() => openSettings(page.id)}
                    endDecorator={page.icon}
                  >
                    {tSettingsTitle(page.titleKey)}
                  </ContextItem>
                ))}
              </ContextSubmenu>
            ))}
          </ContextSubmenu>
        )}
      </>
    );

    const copyGroup = (
      <ContextSubmenu
        label={t("actions.copy")}
        arrow={<ArrowRightIcon weight="fill" />}
      >
        <ContextItem
          onClick={() => void copyUrl(buildSpaceUrl(space.id))}
          endDecorator={<LinkIcon weight="bold" />}
        >
          {t("contextMenu.copyLink")}
        </ContextItem>
        {space.activeVanityCode && (
          <ContextItem
            onClick={() => void copyVanityUrl()}
            endDecorator={<LinkIcon weight="bold" />}
          >
            {tSpace("vanity.copyLink")}
          </ContextItem>
        )}
      </ContextSubmenu>
    );

    const dangerGroup = !isOwner && (
      <>
        <ContextItem
          color="danger"
          endDecorator={<FlagIcon weight="fill" />}
          onClick={() =>
            openModal(
              `report-space-${space.id}`,
              <ReportContentModal
                targetType="space"
                targetId={space.id}
                contentLabel={t("contextMenu.reportSpaceLabel")}
                modalId={`report-space-${space.id}`}
              />
            )
          }
          id={`space-report-${space.id}`}
        >
          {t("contextMenu.reportSpace")}
        </ContextItem>
        <ContextItem
          color="danger"
          endDecorator={<DoorOpenIcon />}
          onClick={() =>
            openModal(
              "leave-space-confirm",
              <SpaceActionConfirm space={space} action="leave" />
            )
          }
          id={`space-leave-${space.id}`}
          textColor={undefined}
        >
          {t("contextMenu.leaveSpace")}
        </ContextItem>
      </>
    );

    const channelsGroup = space.members.me && (
      <ShowAllChannelsItems space={space} />
    );

    const menuGroups: ReactNode[] = [
      readGroup,
      memberGroup,
      linksGroup,
      channelsGroup,
      settingsGroup,
      copyGroup,
      dangerGroup
    ].filter(Boolean);

    return (
      <ContextMenu
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        id={generateMenuIDs.space(space.id, fromSidebar)}
        onVisibilityChange={onVisibilityChange}
        key={space.id}
      >
        {menuGroups.map((group, index) => (
          <Fragment key={index}>
            {index > 0 && <Divider css={{ opacity: 0.5 }} />}
            {group}
          </Fragment>
        ))}
      </ContextMenu>
    );
  }
);
