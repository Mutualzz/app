import { UserAvatar } from "@components/User/UserAvatar";
import { ProfileMarkdownContent } from "@components/Profile/shared/ProfileMarkdownContent";
import { profileBlockSurfaceCss } from "@components/Profile/shared/ProfileBlockBackgroundFill";
import { ProfileScrim } from "@components/Profile/shared/ProfileScrim";
import type { AccountStore } from "@stores/Account.store";
import type { User } from "@stores/objects/User";
import type { UserProfile } from "@stores/objects/UserProfile";
import { ImageFormat, type ProfileHeaderBlock } from "@mutualzz/types";
import {
  resolveProfileBackgroundFill,
  resolveProfileBlockCornerRadius
} from "@mutualzz/ui-core";
import { Box, Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { Paper } from "@renderer/components/Paper";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useAppStore } from "@renderer/hooks/useStores";
import { useContext } from "react";
import {
  ProfileBadgeSettingsContext,
  ProfileNameStyleContext
} from "../shared/profileTheme.utils";
import { ProfileDisplayName } from "../shared/ProfileDisplayName";
import { UserBadges } from "@renderer/components/User/UserBadges";

const AVATAR_SIZE = 72;
const AVATAR_OVERLAP = AVATAR_SIZE / 2;
const DEFAULT_BANNER_HEIGHT = 58;
const BANNER_RENDER_SIZE = 1024;

interface Props {
  user: User | AccountStore;
  profile: UserProfile;
  block?: ProfileHeaderBlock;
  bioOverride?: string | null;
  pronounsOverride?: string | null;
  bannerOverride?: string | null;
  displayNameOverride?: string;
  avatarHashOverride?: string | null;
}

export const ProfileHeaderBlockView = observer(
  ({
    user,
    profile,
    block,
    bioOverride,
    pronounsOverride,
    bannerOverride,
    displayNameOverride,
    avatarHashOverride
  }: Props) => {
    const displayNameStyle = useContext(ProfileNameStyleContext);
    const badgeSettingsOverride = useContext(ProfileBadgeSettingsContext);
    const badgeSettings =
      badgeSettingsOverride !== undefined
        ? badgeSettingsOverride
        : profile.badgeSettings;
    const app = useAppStore();
    const prefersReducedMotion = usePrefersReducedMotion();

    const bannerSource =
      bannerOverride !== undefined ? bannerOverride : profile.banner;

    const bannerUrl = profile.constructBannerUrlFrom(
      bannerSource,
      ImageFormat.WebP,
      BANNER_RENDER_SIZE,
      !prefersReducedMotion && bannerSource?.startsWith("a_")
    );
    const bio = bioOverride !== undefined ? bioOverride : profile.bio;
    const pronouns =
      pronounsOverride !== undefined
        ? pronounsOverride
        : (user.pronouns ?? profile.pronouns);
    const bannerHeight = block?.bannerHeight ?? DEFAULT_BANNER_HEIGHT;
    const bannerFocusY = block?.bannerFocusY ?? 50;
    const headerBackground = block?.backgroundColor?.trim() || null;
    const cornerRadius = resolveProfileBlockCornerRadius(
      block ?? { type: "header" },
      "desktop"
    );

    return (
      <Paper
        direction="column"
        width="100%"
        height="100%"
        overflow="hidden"
        borderRadius={cornerRadius}
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        css={{
          ...profileBlockSurfaceCss
        }}
      >
        {headerBackground ? (
          <Box
            css={{
              position: "absolute",
              inset: 0,
              zIndex: -1,
              background: resolveProfileBackgroundFill(
                headerBackground,
                "transparent"
              ),
              pointerEvents: "none"
            }}
          />
        ) : null}
        <Box
          width="100%"
          flexShrink={0}
          css={{
            height: `${bannerHeight}%`,
            minHeight: 64,
            overflow: "hidden",
            backgroundColor: bannerUrl ? undefined : user.accentColor,
            position: "relative",
            zIndex: 0
          }}
        >
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt=""
              draggable={false}
              css={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: `center ${bannerFocusY}%`,
                display: "block"
              }}
            />
          ) : null}
        </Box>

        <Stack
          direction="row"
          alignItems="flex-start"
          spacing={1.5}
          px={2}
          pb={1.5}
          flex={1}
          minHeight={0}
          minWidth={0}
          css={{
            marginTop: -AVATAR_OVERLAP,
            position: "relative",
            zIndex: 1
          }}
        >
          <Box flexShrink={0}>
            <UserAvatar
              user={user}
              avatarHashOverride={avatarHashOverride}
              size={AVATAR_SIZE}
              badge
            />
          </Box>

          <Stack
            direction="column"
            spacing={bio ? 0.5 : 0}
            flex={1}
            minWidth={0}
            minHeight={0}
            css={{ paddingTop: AVATAR_OVERLAP }}
          >
            <ProfileScrim>
              <Stack
                direction="row"
                alignItems="center"
                spacing={0.75}
                minWidth={0}
                flexWrap="wrap"
              >
                <Typography
                  level="title-md"
                  css={{
                    lineHeight: 1.25,
                    fontSize: "var(--pcf-title)"
                  }}
                >
                  <ProfileDisplayName
                    nameStyle={displayNameStyle}
                    ownerUserId={user.id}
                  >
                    {displayNameOverride || user.displayName}
                  </ProfileDisplayName>
                </Typography>
                {pronouns ? (
                  <>
                    <Typography
                      level="body-sm"
                      textColor="muted"
                      css={{ fontSize: "var(--pcf-sm)", lineHeight: 1.25 }}
                    >
                      ·
                    </Typography>
                    <Typography
                      level="body-sm"
                      textColor="muted"
                      css={{ fontSize: "var(--pcf-sm)", lineHeight: 1.25 }}
                    >
                      {pronouns}
                    </Typography>
                  </>
                ) : null}
              </Stack>
              <UserBadges
                flags={user.flags}
                settings={badgeSettings}
                size={22}
                max={8}
              />
              {bio && (
                <Typography
                  flex={1}
                  minHeight={0}
                  level="body-sm"
                  css={{
                    overflowY: "auto",
                    fontSize: "var(--pcf-sm)",
                    marginTop: 4
                  }}
                >
                  <ProfileMarkdownContent value={bio} />
                </Typography>
              )}
            </ProfileScrim>
          </Stack>
        </Stack>
      </Paper>
    );
  }
);
