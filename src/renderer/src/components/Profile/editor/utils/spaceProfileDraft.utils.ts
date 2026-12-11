import { mergeSpaceProfile } from "@mutualzz/client";
import type { APISpaceMemberProfileSnapshot } from "@mutualzz/types";
import {
  SPACE_BIO_MAX_LENGTH,
  SPACE_PRONOUNS_MAX_LENGTH
} from "@mutualzz/validators";
import i18n from "@renderer/i18n";
import type { SpaceProfileSavePayload } from "@stores/Profile.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { SpaceMemberProfile } from "@stores/objects/SpaceMemberProfile";
import type { UserProfile } from "@stores/objects/UserProfile";
import {
  buildProfileMusicSaveFields,
  createDraftFromProfile,
  prepareBlocksForSave,
  type ProfileDraftState
} from "./profileEditor.utils";

export const SPACE_PROFILE_SETTINGS = [
  { id: "banner", draftKeys: ["banner"] },
  { id: "bio", draftKeys: ["bio"] },
  { id: "pronouns", draftKeys: ["pronouns"] },
  { id: "nameStyle", draftKeys: ["displayNameStyle"] },
  {
    id: "typingEmojis",
    draftKeys: ["typingEmojis", "typingEmojiAnimation", "typingText"]
  },
  { id: "theme", draftKeys: ["theme"] },
  {
    id: "background",
    draftKeys: ["backgroundColor", "backgroundImage", "backgroundImageFit"]
  },
  { id: "pageFont", draftKeys: ["pageFontFamily"] },
  {
    id: "music",
    draftKeys: [
      "profileMusicUrl",
      "profileMusicTrackId",
      "profileMusicTrackSource",
      "profileMusicTitle",
      "profileMusicAuthorName",
      "profileMusicTrackSelection"
    ]
  },
  { id: "badges", draftKeys: ["badgeSettings"] },
  { id: "layout", draftKeys: ["blocks"] }
] as const satisfies readonly {
  id: string;
  draftKeys: readonly (keyof ProfileDraftState)[];
}[];

export type SpaceProfileSetting = (typeof SPACE_PROFILE_SETTINGS)[number];
export type SpaceProfileSettingId = SpaceProfileSetting["id"];

const COMPARE_IGNORED_KEYS = new Set<keyof ProfileDraftState>([
  "profileMusicTrackSelection"
]);

const getSetting = (settingId: SpaceProfileSettingId) =>
  SPACE_PROFILE_SETTINGS.find((setting) => setting.id === settingId)!;

export const isSpaceSettingOverridden = (
  draft: ProfileDraftState,
  mainDraft: ProfileDraftState,
  settingId: SpaceProfileSettingId
) =>
  getSetting(settingId).draftKeys.some(
    (draftKey) =>
      !COMPARE_IGNORED_KEYS.has(draftKey) &&
      JSON.stringify(draft[draftKey] ?? null) !==
        JSON.stringify(mainDraft[draftKey] ?? null)
  );

export const resetSpaceSetting = (
  mainDraft: ProfileDraftState,
  settingId: SpaceProfileSettingId
): Partial<ProfileDraftState> =>
  Object.fromEntries(
    getSetting(settingId).draftKeys.map((draftKey) => [
      draftKey,
      JSON.parse(JSON.stringify(mainDraft[draftKey] ?? null))
    ])
  );

export const createSpaceDraft = (
  mainProfile: UserProfile,
  spaceProfile: SpaceMemberProfile | null | undefined,
  member: SpaceMember | null | undefined
): ProfileDraftState => ({
  ...createDraftFromProfile(
    mergeSpaceProfile(
      mainProfile,
      spaceProfile ?? null,
      member
        ? { banner: member.banner, bio: member.bio, pronouns: member.pronouns }
        : null
    )
  ),
  nickname: member?.nickname ?? "",
  avatar: member?.avatar ?? null
});

export const createSpaceDraftFromSnapshot = (
  mainProfile: UserProfile,
  snapshot: APISpaceMemberProfileSnapshot
): ProfileDraftState => ({
  ...createDraftFromProfile(mergeSpaceProfile(mainProfile, snapshot, snapshot)),
  nickname: snapshot.nickname ?? "",
  avatar: snapshot.avatar ?? null
});

export const validateSpaceDraftForSave = (draft: ProfileDraftState) => {
  if (draft.bio.length > SPACE_BIO_MAX_LENGTH) {
    return i18n.t("profile.spaceProfile.bioTooLong", {
      ns: "settings",
      count: SPACE_BIO_MAX_LENGTH
    });
  }

  if (draft.pronouns.length > SPACE_PRONOUNS_MAX_LENGTH) {
    return i18n.t("profile.spaceProfile.pronounsTooLong", {
      ns: "settings",
      count: SPACE_PRONOUNS_MAX_LENGTH
    });
  }

  return null;
};

export const buildSpaceProfileSavePayload = (
  draft: ProfileDraftState,
  mainDraft: ProfileDraftState,
  canChangeNickname: boolean
): SpaceProfileSavePayload => {
  const overridden = (settingId: SpaceProfileSettingId) =>
    isSpaceSettingOverridden(draft, mainDraft, settingId);

  const useBackground = overridden("background");

  return {
    ...(canChangeNickname ? { nickname: draft.nickname?.trim() || null } : {}),
    avatar: draft.avatar ?? null,
    banner: overridden("banner") ? draft.banner : null,
    bio: overridden("bio") ? draft.bio.trim() || null : null,
    pronouns: overridden("pronouns") ? draft.pronouns.trim() || null : null,
    displayNameStyle: overridden("nameStyle") ? draft.displayNameStyle : null,
    typingEmojis: overridden("typingEmojis") ? draft.typingEmojis : null,
    typingEmojiAnimation: overridden("typingEmojis")
      ? draft.typingEmojiAnimation
      : null,
    typingText: overridden("typingEmojis") ? draft.typingText : null,
    theme: overridden("theme") ? draft.theme : null,
    backgroundColor: useBackground ? draft.backgroundColor : null,
    backgroundImage: useBackground ? draft.backgroundImage : null,
    backgroundImageFit: useBackground ? draft.backgroundImageFit : null,
    pageFontFamily: overridden("pageFont") ? draft.pageFontFamily : null,
    badgeSettings: overridden("badges") ? draft.badgeSettings : null,
    ...(overridden("music")
      ? buildProfileMusicSaveFields(draft)
      : {
          profileMusicUrl: null,
          profileMusicTrackId: null,
          profileMusicTrackSource: null,
          profileMusicTitle: null,
          profileMusicAuthorName: null
        }),
    blocks: overridden("layout") ? prepareBlocksForSave(draft.blocks) : null
  };
};

export const getDraftDisplayNameOverride = (draft: ProfileDraftState) =>
  draft.nickname?.trim() || undefined;

export const getDraftAvatarOverride = (draft: ProfileDraftState) =>
  draft.avatar === undefined ? undefined : draft.avatar || null;
