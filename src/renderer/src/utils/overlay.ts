import { type ColorLike, createColor } from "@mutualzz/ui-core";
import type {
  OverlaySettings,
  OverlayToast,
  OverlayToastFilter,
  OverlayVoiceAvatarSize,
  OverlayVoiceMembersFilter,
  OverlayVoiceNameDisplay
} from "@renderer/overlay/types";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { isElectron } from "@utils/index";

export const DEFAULT_OVERLAY_SETTINGS: OverlaySettings = {
  enabled: false,
  hotkey: "Shift+\\",
  opacity: 1,
  toasts: "all",
  voiceActivityToasts: true,
  chatChannelId: null,
  voiceMembers: "everyone",
  voiceNames: "always",
  voiceAvatarSize: "small"
};

export const OVERLAY_TOAST_FILTERS: OverlayToastFilter[] = [
  "all",
  "dms",
  "mentions",
  "off"
];

export const OVERLAY_VOICE_MEMBERS_FILTERS: OverlayVoiceMembersFilter[] = [
  "everyone",
  "speaking"
];

export const OVERLAY_VOICE_NAME_DISPLAYS: OverlayVoiceNameDisplay[] = [
  "always",
  "speaking",
  "never"
];

export const OVERLAY_VOICE_AVATAR_SIZES: OverlayVoiceAvatarSize[] = [
  "small",
  "large"
];

export const isOverlaySupported =
  isElectron && (window.api.overlay.isSupported || import.meta.env.DEV);

export function shouldSendOverlayToast(
  filter: OverlayToastFilter,
  isDirect: boolean
) {
  if (filter === "all") return true;
  if (filter === "dms") return isDirect;
  if (filter === "mentions") return !isDirect;
  return false;
}

export function resolveOverlayAvatarUrl(
  member?: SpaceMember | null,
  user?: User | null
) {
  const memberAvatarUrl = member?.constructAvatarUrl(false, 64);
  if (memberAvatarUrl) return memberAvatarUrl;
  if (!user) return null;

  const defaultAvatarColor = user.defaultAvatar.color;
  const version =
    defaultAvatarColor && createColor(defaultAvatarColor as ColorLike).isLight()
      ? "dark"
      : "light";

  return user.constructAvatarUrl(false, version, 64);
}

export function sendOverlayToast(toast: OverlayToast) {
  if (isElectron) window.api.overlay.sendToast(toast);
}
