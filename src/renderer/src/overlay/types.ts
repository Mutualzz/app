import { type Theme } from "@emotion/react";
import { type UiDensityScale } from "@mutualzz/ui-core";
import type { TimestampStyle } from "@mutualzz/client";

export interface OverlayThemeSnapshot {
  theme: Omit<Theme, "spacing" | "breakpoints">;
  uiDensity: UiDensityScale;
}

export interface OverlayVoiceMember {
  userId: string;
  name: string;
  nameColor: string | null;
  avatarUrl: string | null;
  speaking: boolean;
  selfMuted: boolean;
  selfDeafened: boolean;
  spaceMuted: boolean;
  spaceDeafened: boolean;
}

export interface OverlayVoiceControls {
  muted: boolean;
  deafened: boolean;
  spaceMuted: boolean;
  spaceDeafened: boolean;
  pushToTalkActive: boolean;
}

export interface OverlayVoiceSnapshot {
  channelName: string | null;
  members: OverlayVoiceMember[];
  controls: OverlayVoiceControls;
}

export interface OverlayToast {
  id: string;
  authorName: string;
  location: string | null;
  body: string;
  avatarUrl: string | null;
  channelId: string;
  messageId: string | null;
}

export interface OverlayLabels {
  openChannel: string;
  mute: string;
  unmute: string;
  deafen: string;
  undeafen: string;
  disconnect: string;
  pin: string;
  unpin: string;
  widgetVoice: string;
  widgetStatus: string;
  widgetChat: string;
  widgetNotifications: string;
  widgetSettings: string;
  opacity: string;
  moveWidget: string;
  openApp: string;
  close: string;
}

export interface OverlayChatPerson {
  name: string;
  color: string | null;
  avatarUrl: string | null;
}

export interface OverlayChatRole {
  name: string;
  color: string | null;
}

export interface OverlayChatTimestamp {
  seconds: number;
  style: TimestampStyle;
}

export interface OverlayChatLookups {
  users: Record<string, OverlayChatPerson>;
  roles: Record<string, OverlayChatRole>;
  channels: Record<string, string>;
  timestamps: Record<string, OverlayChatTimestamp>;
  unknownUser: string;
  unknownRole: string;
}

export interface OverlayChatMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorColor: string | null;
  avatarUrl: string | null;
  time: string;
  createdAt: number;
  html: string;
}

export interface OverlayChatSnapshot {
  channelId: string | null;
  channelName: string | null;
  placeholder: string;
  canSend: boolean;
  locale: string;
  messages: OverlayChatMessage[];
  lookups: OverlayChatLookups;
}

export type OverlayAction =
  | { type: "toggleMute" }
  | { type: "toggleDeafen" }
  | { type: "disconnect" }
  | { type: "openApp" }
  | { type: "close" }
  | { type: "openMessage"; channelId: string; messageId: string }
  | { type: "sendMessage"; channelId: string; content: string };

export type OverlayToastFilter = "all" | "dms" | "mentions" | "off";

export type OverlayVoiceMembersFilter = "everyone" | "speaking";

export type OverlayVoiceNameDisplay = "always" | "speaking" | "never";

export type OverlayVoiceAvatarSize = "small" | "large";

export interface OverlayVoiceDisplay {
  members: OverlayVoiceMembersFilter;
  names: OverlayVoiceNameDisplay;
  avatarSize: OverlayVoiceAvatarSize;
}

export interface OverlaySettings {
  enabled: boolean;
  hotkey: string;
  toasts: OverlayToastFilter;
  voiceActivityToasts: boolean;
  chatChannelId: string | null;
  voiceMembers: OverlayVoiceMembersFilter;
  voiceNames: OverlayVoiceNameDisplay;
  voiceAvatarSize: OverlayVoiceAvatarSize;
}

export interface OverlayWindowSettings {
  enabled: boolean;
  accelerator: string;
  voice: OverlayVoiceDisplay;
}

export interface OverlayPageSettings {
  voice: OverlayVoiceDisplay;
}
