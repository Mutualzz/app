import { CosmeticHoverScope } from "@components/Cosmetics/CosmeticMotion";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { BotTag } from "@components/User/BotTag";
import { UserAvatar } from "@components/User/UserAvatar";
import { ProfileMarkdownContent } from "@components/Profile/shared/ProfileMarkdownContent";
import { ProfileScrim } from "@components/Profile/shared/ProfileScrim";
import {
  MarkdownInput,
  type MarkdownInputHandle
} from "@components/Markdown/MarkdownInput/MarkdownInput";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useAddBot } from "@hooks/useAddBot";
import { useAppStore } from "@hooks/useStores";
import type { User } from "@stores/objects/User";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import { buildProfileBackgroundCss } from "@mutualzz/ui-core";
import {
  CDNRoutes,
  ImageFormat,
  type APIBadgeSettings,
  type APIDisplayNameStyle,
  type APIProfileTheme
} from "@mutualzz/types";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isBotUser } from "@utils/botUser";
import type { AccountStore } from "@stores/Account.store";
import { REST } from "@stores/REST.store";
import { UserPresenceCard } from "@components/Profile/popout/UserPresenceCard";
import { UserRolesList } from "@components/Profile/popout/UserRolesList";
import { SmallActivityStatus } from "@components/SmallActivityStatus";
import { useGoogleFont } from "@hooks/useGoogleFont";
import { Box, Skeleton, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { ScrollIcon } from "@phosphor-icons/react";
import { ProfileConnectionsChips } from "@components/Profile/shared/ProfileConnectionsChips";
import { RecentActivitiesSection } from "@components/Profile/shared/RecentActivitiesSection";
import { getNonCustomActivities } from "@mutualzz/client";
import { useTranslation } from "react-i18next";
import { Snowflake } from "@mutualzz/client";
import type { Editor } from "slate";
import { toast } from "react-toastify";
import { formatRestError } from "@mutualzz/client";
import { ProfileDisplayName } from "../shared/ProfileDisplayName";
import {
  getScopedThemeCss,
  ProfileThemeScope,
  useProfileScopedTheme
} from "../shared/ProfileThemeScope";
import { UserBadges } from "@components/User/UserBadges";
import type { AvatarCosmeticOverrides } from "@components/Cosmetics/CosmeticDecoration";
import { CosmeticProfileEffect } from "@components/Cosmetics/CosmeticProfileEffect";
import {
  CosmeticProfileFrame,
  frameCardRadius
} from "@components/Cosmetics/CosmeticFrame";
import { useEquippedCosmeticSpec } from "@components/Cosmetics/useEquippedCosmeticSpec";
import { ProfileViewSwitchLine } from "../shared/ProfileViewSwitchLine";
import { useSpaceProfileView } from "../shared/useSpaceProfileView";

export interface ProfilePopoutPreview {
  bio: string;
  pronouns: string;
  banner: string | null;
  backgroundColor: string | null;
  backgroundImage: string | null;
  pageFontFamily: string | null;
  theme: APIProfileTheme | null;
  displayNameStyle: APIDisplayNameStyle | null;
  badgeSettings?: APIBadgeSettings | null;
  nickname?: string;
  avatarHash?: string | null;
}

export type ProfilePopoutEditPart =
  | "banner"
  | "avatar"
  | "name"
  | "pronouns"
  | "bio";

export interface ProfilePopoutViewAs {
  profileHidden: boolean;
  canDm: boolean;
  showActivity: boolean;
  showRecentActivity: boolean;
}

interface Props {
  user: User | AccountStore;
  member?: SpaceMember;
  preview?: ProfilePopoutPreview;
  cosmeticOverrides?: AvatarCosmeticOverrides;
  onEditPart?: (part: ProfilePopoutEditPart) => void;
  viewAs?: ProfilePopoutViewAs;
}

export const UserProfilePopout = observer(
  ({ user, member, preview, cosmeticOverrides, onEditPart, viewAs }: Props) => {
    const app = useAppStore();
    const navigate = useNavigate();
    const { theme } = useTheme();
    const { t } = useTranslation("chat");
    const inputRef = useRef<MarkdownInputHandle>(null);
    const [content, setContent] = useState("");

    const isSelf =
      app.account?.id != null && String(app.account.id) === String(user.id);
    const relationship = app.relationships.getForMe(user.id);
    const iBlockedThem =
      !!relationship?.isBlocked && relationship.userId === app.account?.id;
    const theyBlockedMe =
      !!relationship?.isBlocked && relationship.userId !== app.account?.id;
    const isBot = isBotUser(user);
    const denyMessaging =
      !!user.flags?.has("System") ||
      iBlockedThem ||
      ("viewerCanDm" in user && user.viewerCanDm === false) ||
      (!!viewAs && !viewAs.canDm);
    const isPreview = !!preview;
    const { canAddBot, openAddPage } = useAddBot(user.id, isBot && !isPreview);

    const editHoverCss = (outlineOffset: number) =>
      onEditPart
        ? {
            cursor: "pointer",
            "&:hover, &:focus-visible": {
              outline: `2px dashed ${theme.colors.primary}`,
              outlineOffset
            }
          }
        : undefined;

    const editTarget = (part: ProfilePopoutEditPart) =>
      onEditPart
        ? {
            role: "button",
            tabIndex: 0,
            onClick: () => onEditPart(part),
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onEditPart(part);
            }
          }
        : {};

    const spaceView = useSpaceProfileView(
      user.id,
      isPreview ? null : (member?.spaceId ?? null)
    );
    const viewMember = isPreview || spaceView.showingSpace ? member : undefined;
    const displayName =
      preview?.nickname !== undefined
        ? preview.nickname.trim() || user.displayName
        : (viewMember?.displayName ?? user.displayName);

    useEffect(() => {
      if (isSelf) return;
      void app.users.resolve(user.id);
    }, [app.users, isSelf, user.id]);

    const { mutate: sendMessage, isPending: sending } = useMutation({
      mutationKey: ["profile-popout-dm", user.id],
      mutationFn: async (messageContent: string) => {
        if (theyBlockedMe) throw new Error(t("cannotMessagePerson"));
        const channel = await app.channels.openDM(user.id);
        await channel.sendMessage({
          content: messageContent,
          nonce: Snowflake.generate()
        });
        return channel;
      },
      onSuccess: (channel) => {
        setContent("");
        const editor = inputRef.current?.editor;
        if (editor) {
          editor.select({ anchor: editor.start([]), focus: editor.end([]) });
          editor.removeNodes();
          editor.delete();
          editor.insertNode({ type: "line", children: [{ text: "" }] });
        }
        navigate({
          to: "/@me/$channelId",
          params: { channelId: channel.id },
          replace: true
        });
      },
      onError: (err) => {
        toast.error(formatRestError(err, t("cannotMessagePerson")));
      }
    });

    const { data: fetchedProfile, isFetched: profileFetchDone } = useQuery({
      queryKey: ["profile-popout", user.id, app.account?.id],
      enabled: !!user.id && !isPreview,
      queryFn: () => app.profiles.resolve(user.id, true)
    });

    const profileRestricted = viewAs
      ? viewAs.profileHidden
      : !isSelf && profileFetchDone && fetchedProfile === undefined;
    const displayProfile = profileRestricted
      ? undefined
      : (fetchedProfile ?? app.profiles.get(user.id));
    void displayProfile?.updatedAt;
    const profileSource = preview ?? spaceView.mergedProfile ?? displayProfile;
    const shownPronouns = preview
      ? preview.pronouns
      : (viewMember?.pronouns ?? user.pronouns ?? profileSource?.pronouns);
    const shownBio = (isPreview ? null : viewMember?.bio) ?? profileSource?.bio;

    useEffect(() => {
      if (profileRestricted || isPreview) return;
      app.gateway.subscribeUser(user.id);
      return () => app.gateway.unsubscribeUser(user.id);
    }, [app.gateway, user.id, profileRestricted, isPreview]);

    const { fontFamily } = useGoogleFont(
      profileSource?.pageFontFamily,
      user.id
    );

    const prefersReducedMotion = usePrefersReducedMotion();
    const presence = profileRestricted ? undefined : app.presence.get(user.id);
    const showActivity = !viewAs || viewAs.showActivity;
    const showRecentActivity = !viewAs || viewAs.showRecentActivity;
    const bannerSource = preview
      ? preview.banner
      : viewMember?.banner || displayProfile?.banner;
    const bannerUrl =
      profileRestricted || !bannerSource
        ? undefined
        : REST.makeCDNUrl(
            CDNRoutes.profileBanner(
              user.id,
              bannerSource,
              ImageFormat.WebP,
              512,
              !prefersReducedMotion && bannerSource.startsWith("a_")
            )
          );

    const { data: userConnections } = useQuery({
      queryKey: ["user-connections-public", user.id],
      enabled: !profileRestricted,
      queryFn: async () => {
        try {
          return await app.rest.get<{
            connections: {
              provider: string;
              displayName: string | null;
              externalUrl: string | null;
            }[];
          }>(`/users/${user.id}/connections`);
        } catch {
          return { connections: [] };
        }
      },
      staleTime: 60_000
    });

    const scopedTheme = useProfileScopedTheme(
      profileRestricted ? null : profileSource?.theme
    );
    const surfaceFallback = scopedTheme
      ? String(scopedTheme.colors.background)
      : theme.colors.surface;

    const backgroundSource = preview
      ? preview.backgroundImage
      : spaceView.mergedProfile
        ? spaceView.mergedProfile.backgroundImage
        : displayProfile?.backgroundImage;
    const backgroundImageUrl = profileRestricted
      ? null
      : (displayProfile?.constructBackgroundUrlFrom(
          backgroundSource,
          ImageFormat.WebP,
          1024,
          !prefersReducedMotion && backgroundSource?.startsWith("a_")
        ) ?? null);
    const profileBackground = profileRestricted
      ? theme.colors.surface
      : buildProfileBackgroundCss({
          backgroundColor: profileSource?.backgroundColor,
          backgroundImageUrl,
          fallback: surfaceFallback
        });

    const frameSpec = useEquippedCosmeticSpec(
      "profileFrame",
      user.id,
      viewMember,
      cosmeticOverrides && "profileFrame" in cosmeticOverrides
        ? cosmeticOverrides.profileFrame
        : undefined
    );
    const hasFrame = !!frameSpec?.layers.length;

    const canSubmit = !!content.trim() && !denyMessaging && !sending && !viewAs;

    const handleSubmit = () => {
      if (!canSubmit) return;
      sendMessage(content.trim());
    };

    const onKeyDown = (e: KeyboardEvent, _editor: Editor) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    };

    return (
      <ProfileThemeScope scopedTheme={scopedTheme}>
        <CosmeticHoverScope>
          <CosmeticProfileFrame spec={frameSpec}>
            <Paper
              width={360}
              direction="column"
              borderRadius={hasFrame ? frameCardRadius(frameSpec) : 12}
              elevation={app.settings?.preferEmbossed ? 5 : 2}
              position="relative"
              overflow="hidden"
              css={{ whiteSpace: "normal", ...getScopedThemeCss(scopedTheme) }}
            >
              <Box
                position="absolute"
                top={0}
                left={0}
                right={0}
                bottom={0}
                css={{ background: profileBackground }}
              />

              <Box
                position="relative"
                css={{ zIndex: 1, ...(fontFamily ? { fontFamily } : {}) }}
              >
                <Box position="relative" css={{ marginBottom: 40 }}>
                  <Box
                    height={96}
                    {...editTarget("banner")}
                    css={{
                      ...editHoverCss(-2),
                      borderTopLeftRadius: 12,
                      borderTopRightRadius: 12,
                      overflow: "hidden",
                      background: bannerUrl
                        ? `url("${bannerUrl}") center / cover no-repeat`
                        : user.accentColor
                    }}
                  />

                  <Box
                    position="absolute"
                    left={2.5}
                    bottom={0}
                    {...editTarget("avatar")}
                    css={{
                      ...editHoverCss(2),
                      borderRadius: 9999,
                      transform: "translateY(50%)",
                      zIndex: 1
                    }}
                  >
                    <UserAvatar
                      user={user}
                      member={viewMember}
                      avatarHashOverride={preview?.avatarHash}
                      cosmeticOverrides={cosmeticOverrides}
                      size={80}
                      badge
                      disableContextMenu
                      css={{
                        ":hover": isBot
                          ? undefined
                          : {
                              filter: "brightness(0.9)",
                              cursor: "pointer",
                              transition: "filter 0.2s ease-in-out"
                            }
                      }}
                      onClick={() => {
                        if (onEditPart || isPreview || viewAs || isBot) return;
                        void app.profiles.resolve(user.id, true).finally(() => {
                          navigate({
                            to: "/users/$username",
                            params: { username: user.username.toLowerCase() },
                            search: member ? { spaceId: member.spaceId } : {}
                          });
                        });
                      }}
                    />
                  </Box>
                </Box>

                <Stack direction="column" spacing={1.25} px={2} pb={2}>
                  <ProfileScrim>
                    <Stack direction="column" spacing={0.25}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={0.75}
                        minWidth={0}
                        flexWrap="wrap"
                      >
                        <Typography
                          level="title-md"
                          {...editTarget("name")}
                          css={editHoverCss(2)}
                        >
                          <ProfileDisplayName
                            nameStyle={profileSource?.displayNameStyle}
                            ownerUserId={user.id}
                          >
                            {displayName}
                          </ProfileDisplayName>
                        </Typography>
                        <BotTag user={user} />
                        {!profileRestricted && (shownPronouns || onEditPart) ? (
                          <>
                            <Typography level="body-sm" textColor="muted">
                              ·
                            </Typography>
                            <Typography
                              level="body-sm"
                              textColor="muted"
                              {...editTarget("pronouns")}
                              css={editHoverCss(2)}
                            >
                              {shownPronouns ||
                                t(
                                  "settings:onboarding.steps.profile.addPronouns"
                                )}
                            </Typography>
                          </>
                        ) : null}
                      </Stack>
                      <Typography level="body-sm" css={{ opacity: 0.7 }}>
                        @{user.username}
                      </Typography>
                      {spaceView.space && (
                        <ProfileViewSwitchLine
                          space={spaceView.space}
                          value={spaceView.view}
                          onChange={spaceView.setView}
                        />
                      )}
                      <UserBadges
                        flags={user.flags}
                        settings={
                          preview
                            ? (preview.badgeSettings ?? null)
                            : spaceView.mergedProfile
                              ? (spaceView.mergedProfile.badgeSettings ?? null)
                              : user.badgeSettings
                        }
                        size={20}
                      />
                      {!profileRestricted && presence && (
                        <SmallActivityStatus
                          userId={user.id}
                          presence={presence}
                          customOnly
                        />
                      )}
                    </Stack>
                    {!isPreview && !profileFetchDone && !displayProfile && (
                      <Skeleton
                        lines={2}
                        fontSize={13}
                        css={{ marginTop: theme.spacing(2) }}
                      />
                    )}
                    {!profileRestricted && shownBio && (
                      <Box
                        {...editTarget("bio")}
                        css={{
                          ...editHoverCss(2),
                          marginTop: theme.spacing(2)
                        }}
                      >
                        <ProfileMarkdownContent
                          value={shownBio}
                          lineClamp={3}
                        />
                      </Box>
                    )}
                    {onEditPart && !shownBio && (
                      <Typography
                        level="body-sm"
                        textColor="muted"
                        {...editTarget("bio")}
                        css={{
                          ...editHoverCss(2),
                          marginTop: theme.spacing(2)
                        }}
                      >
                        {t("settings:onboarding.steps.profile.addBio")}
                      </Typography>
                    )}
                  </ProfileScrim>

                  {!isPreview && member?.showsPendingRulesBadge && (
                    <Stack direction="row" alignItems="center" spacing={1.5}>
                      <ScrollIcon
                        size={16}
                        weight="fill"
                        color={theme.colors.warning}
                      />
                      <Typography level="body-xs" textColor="secondary">
                        {t("space:moderation.pendingRules")}
                      </Typography>
                    </Stack>
                  )}

                  {!isPreview && member && <UserRolesList member={member} />}

                  {!profileRestricted && presence && showActivity && (
                    <UserPresenceCard presence={presence} />
                  )}

                  {!profileRestricted && showRecentActivity && (
                    <RecentActivitiesSection
                      userId={user.id}
                      liveActivities={
                        presence &&
                        (presence.status === "online" ||
                          presence.status === "idle" ||
                          presence.status === "dnd")
                          ? getNonCustomActivities(presence)
                          : []
                      }
                      iconSize={28}
                      compact
                    />
                  )}

                  {!profileRestricted && (
                    <ProfileConnectionsChips
                      connections={userConnections?.connections ?? []}
                    />
                  )}

                  {canAddBot && (
                    <Button color="success" onClick={openAddPage}>
                      {t("space:addBot.add")}
                    </Button>
                  )}

                  {!isBot && (!isSelf || viewAs) && (
                    <MarkdownInput
                      ref={inputRef}
                      variant="soft"
                      value={content}
                      onChange={setContent}
                      onKeyDown={onKeyDown}
                      disabled={denyMessaging || sending || !!viewAs}
                      emojiPicker={!denyMessaging}
                      mentions={false}
                      gifPicker={false}
                      timestampPicker={false}
                      stickerPicker={false}
                      placeholder={
                        iBlockedThem
                          ? t("composer.placeholder.blocked")
                          : denyMessaging
                            ? t("composer.placeholder.notAccepting", {
                                name: displayName
                              })
                            : t("composer.placeholder.dm", {
                                name: displayName
                              })
                      }
                    />
                  )}
                </Stack>
              </Box>
              <CosmeticProfileEffect
                userId={user.id}
                member={viewMember}
                specOverride={cosmeticOverrides?.profileEffect}
              />
            </Paper>
          </CosmeticProfileFrame>
        </CosmeticHoverScope>
      </ProfileThemeScope>
    );
  }
);
