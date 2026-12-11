import { Paper } from "@components/Paper";
import { UserProfilePopout } from "@components/Profile/popout/UserProfilePopout";
import { MockMessage } from "@components/ThemeCreator/mock/MockMessage";
import {
  PreviewAvatar,
  PreviewName
} from "@components/ThemeCreator/mock/MockParts";
import {
  MOCK_MEMBER_NAME_COLOR,
  mockUsers
} from "@components/ThemeCreator/mock/mockData";
import type { PreviewPerson } from "@components/ThemeCreator/mock/usePreviewData";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import { calendarStrings } from "@mutualzz/client";
import type { ColorLike } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import dayjs from "dayjs";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { NameplatePreviewRow } from "./NameplatePreviewRow";

const PREVIEW_SIZES = [24, 32, 40, 56];

const PreviewSection = ({
  label,
  children
}: {
  label: string;
  children: ReactNode;
}) => (
  <Stack direction="column" spacing={1}>
    <Typography level="label-xs" textColor="muted">
      {label}
    </Typography>
    {children}
  </Stack>
);

export const CosmeticCreatorPreview = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.cosmeticCreator;
  const spec = creator.previewSpec;
  const isNameplate = creator.values.kind === "nameplate";
  const isProfileEffect = creator.values.kind === "profileEffect";
  const isProfileFrame = creator.values.kind === "profileFrame";
  const libraryPreview = creator.showingLibraryPreview
    ? creator.libraryPreview
    : null;
  const libraryAuthor =
    libraryPreview?.author?.globalName ?? libraryPreview?.author?.username;
  const embossed = app.settings?.preferEmbossed ?? false;
  const account = app.account;
  const accountUser = account ? app.users.get(account.id) : null;
  const space = creator.spaceId ? app.spaces.get(creator.spaceId) : undefined;
  const member = account ? space?.members.get(account.id) : undefined;
  const time = dayjs().hour(12).minute(30).calendar(undefined, calendarStrings);

  if (!account) return null;

  const you: PreviewPerson = {
    key: "alice",
    name: member?.displayName ?? account.displayName,
    status: app.presence.get(account.id)?.status ?? "online",
    user: account,
    member,
    nameStyle: accountUser?.displayNameStyle ?? null,
    roleColor: member?.highestRole?.color ?? null,
    accentColor: account.accentColor,
    mockAvatarType: mockUsers.alice.avatarType,
    isOwner: space?.ownerId === account.id
  };
  const memberNameColor = (you.roleColor ??
    MOCK_MEMBER_NAME_COLOR) as ColorLike;

  return (
    <Paper
      width="100%"
      height="100%"
      direction="column"
      spacing={3}
      p={3}
      borderRadius={12}
      variant="elevation"
      elevation={embossed ? 5 : 1}
      css={{ overflowY: "auto" }}
    >
      <Stack direction="column" spacing={0.5}>
        <Typography level="title-md" fontWeight={700}>
          {t("cosmeticCreator.preview")}
        </Typography>
        {libraryPreview && (
          <Typography level="body-sm" textColor="muted">
            {libraryAuthor
              ? t("cosmeticCreator.library.previewingBy", {
                  name: libraryPreview.name,
                  author: libraryAuthor
                })
              : t("cosmeticCreator.library.previewing", {
                  name: libraryPreview.name
                })}
          </Typography>
        )}
      </Stack>

      {isProfileEffect || isProfileFrame ? (
        <Stack
          direction="row"
          spacing={4}
          flexWrap="wrap"
          alignItems="flex-start"
        >
          <PreviewSection label={t("cosmeticCreator.previewPlaces.profile")}>
            <div inert css={{ flexShrink: 0 }}>
              <UserProfilePopout
                user={account}
                member={member}
                cosmeticOverrides={
                  isProfileFrame
                    ? { profileFrame: spec }
                    : { profileEffect: spec }
                }
              />
            </div>
          </PreviewSection>
          {isProfileEffect && !spec.layers.length && (
            <Typography level="body-sm" textColor="muted">
              {t("cosmeticCreator.previewPlaces.addEffectImage")}
            </Typography>
          )}
        </Stack>
      ) : isNameplate ? (
        <Stack direction="column" spacing={3}>
          <Typography level="body-sm" textColor="muted">
            {t("cosmeticCreator.previewPlaces.hoverHint")}
          </Typography>
          <PreviewSection label={t("cosmeticCreator.previewPlaces.memberList")}>
            <Paper
              surfaceRole="chrome"
              variant={embossed ? "elevation" : "outlined"}
              elevation={0}
              direction="column"
              borderRadius={12}
              p={1}
              width={240}
            >
              <NameplatePreviewRow spec={spec}>
                <PreviewAvatar person={you} size={36} badge />
                <Typography
                  flex={1}
                  whiteSpace="nowrap"
                  overflow="hidden"
                  textOverflow="ellipsis"
                  level="label-sm"
                  textColor={memberNameColor}
                >
                  <PreviewName
                    person={you}
                    fallbackColor={String(memberNameColor)}
                  />
                </Typography>
              </NameplatePreviewRow>
            </Paper>
          </PreviewSection>

          <PreviewSection label={t("cosmeticCreator.previewPlaces.dmList")}>
            <Paper
              surfaceRole="chrome"
              variant={embossed ? "elevation" : "outlined"}
              elevation={0}
              direction="column"
              borderRadius={12}
              p={1}
              width={240}
            >
              <NameplatePreviewRow spec={spec}>
                <UserAvatar
                  user={accountUser}
                  size={40}
                  badge
                  disableContextMenu
                />
                <Typography
                  flex={1}
                  whiteSpace="nowrap"
                  overflow="hidden"
                  textOverflow="ellipsis"
                  level="label-sm"
                  textColor="secondary"
                  weight={600}
                >
                  <PreviewName person={you} />
                </Typography>
              </NameplatePreviewRow>
            </Paper>
          </PreviewSection>
        </Stack>
      ) : (
        <Stack
          direction="row"
          spacing={4}
          flexWrap="wrap"
          alignItems="flex-start"
        >
          <Stack direction="column" spacing={3} flex="1 1 360px" minWidth={0}>
            <PreviewSection label={t("cosmeticCreator.previewPlaces.chat")}>
              <Paper
                variant={embossed ? "elevation" : "outlined"}
                elevation={0}
                direction="column"
                borderRadius={12}
                py={1.5}
              >
                <MockMessage
                  person={you}
                  time={time}
                  content={t(
                    `cosmeticCreator.kindText.${creator.values.kind}.message`
                  )}
                  cosmeticOverrides={{ decoration: spec }}
                />
              </Paper>
            </PreviewSection>

            <PreviewSection
              label={t("cosmeticCreator.previewPlaces.memberList")}
            >
              <Paper
                surfaceRole="chrome"
                variant={embossed ? "elevation" : "outlined"}
                elevation={0}
                direction="column"
                borderRadius={12}
                p={1}
                width={240}
              >
                <Paper
                  variant="plain"
                  borderRadius={8}
                  direction="row"
                  alignItems="center"
                  spacing={1.75}
                  width="100%"
                  p={1}
                >
                  <PreviewAvatar
                    person={you}
                    size={36}
                    badge
                    cosmeticOverrides={{ decoration: spec }}
                  />
                  <Typography
                    flex={1}
                    whiteSpace="nowrap"
                    overflow="hidden"
                    textOverflow="ellipsis"
                    level="label-sm"
                    textColor={memberNameColor}
                  >
                    <PreviewName
                      person={you}
                      fallbackColor={String(memberNameColor)}
                    />
                  </Typography>
                </Paper>
              </Paper>
            </PreviewSection>

            <PreviewSection label={t("cosmeticCreator.previewPlaces.sizes")}>
              <Stack direction="row" alignItems="flex-end" spacing={4}>
                {PREVIEW_SIZES.map((size) => (
                  <Stack
                    key={size}
                    direction="column"
                    alignItems="center"
                    spacing={1}
                  >
                    <UserAvatar
                      user={accountUser}
                      size={size}
                      cosmeticOverrides={{ decoration: spec }}
                      disableContextMenu
                    />
                    <Typography level="body-xs" textColor="muted">
                      {size} px
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </PreviewSection>
          </Stack>

          <PreviewSection label={t("cosmeticCreator.previewPlaces.profile")}>
            <div inert css={{ flexShrink: 0 }}>
              <UserProfilePopout
                user={account}
                member={member}
                cosmeticOverrides={{ decoration: spec }}
              />
            </div>
          </PreviewSection>
        </Stack>
      )}
    </Paper>
  );
});
