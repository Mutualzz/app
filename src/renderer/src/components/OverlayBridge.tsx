import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { useTheme } from "@mutualzz/ui-web";
import { useAppStore } from "@renderer/hooks/useStores";
import { useVoiceControls } from "@renderer/hooks/useVoiceControls";
import type {
  OverlayAction,
  OverlayVoiceMember,
  OverlayVoiceSnapshot
} from "@renderer/overlay/types";
import { type AppStore } from "@renderer/stores/App.store";
import { isElectron } from "@renderer/utils";
import { openChannelMessage } from "@renderer/utils/openChannelMessage";
import { toElectronAccelerator } from "@renderer/utils/keyboardShortcuts";
import {
  buildOverlayChatSource,
  renderOverlayChatSnapshot,
  resolveOverlayChatChannel
} from "@renderer/utils/overlayChat";
import { Snowflake } from "@mutualzz/client";
import {
  isOverlaySupported,
  resolveOverlayAvatarUrl,
  sendOverlayToast
} from "@renderer/utils/overlay";
import { useNavigate } from "@tanstack/react-router";
import { comparer, reaction } from "mobx";
import { observer } from "mobx-react-lite";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

const NO_VOICE_CONTROLS = {
  muted: false,
  deafened: false,
  spaceMuted: false,
  spaceDeafened: false,
  pushToTalkActive: false
};

function buildVoiceSnapshot(app: AppStore): OverlayVoiceSnapshot {
  const voice = app.voice;
  if (!voice.currentChannelId)
    return { channelName: null, members: [], controls: NO_VOICE_CONTROLS };

  const selfId = app.account?.id;

  return {
    channelName: voice.channel?.space
      ? markdownToPlainText(voice.channel.name) || null
      : (voice.channel?.name ?? null),
    members: voice.voiceStates.map((state) => {
      const isSelf = state.userId === selfId;
      return {
        userId: state.userId,
        name: state.member?.displayName ?? state.user?.displayName ?? "",
        nameColor: state.member?.highestRole?.color ?? null,
        avatarUrl: resolveOverlayAvatarUrl(state.member, state.user),
        speaking:
          (voice.isUserSpeaking(state.userId) &&
            !(isSelf && voice.effectiveSelfMute)) ||
          voice.isUserPlayingSound(state.userId),
        selfMuted: isSelf ? voice.selfMute : state.selfMute,
        selfDeafened: isSelf ? voice.selfDeaf : state.selfDeaf,
        spaceMuted: state.spaceMute,
        spaceDeafened: state.spaceDeaf
      };
    }),
    controls: {
      muted: voice.effectiveSelfMute,
      deafened: voice.effectiveSelfDeaf,
      spaceMuted: voice.spaceMute,
      spaceDeafened: voice.spaceDeaf,
      pushToTalkActive: voice.pushToTalkActive
    }
  };
}

interface VoiceRoster {
  channelId: string | null;
  channelName: string | null;
  members: Pick<OverlayVoiceMember, "userId" | "name" | "avatarUrl">[];
}

function buildVoiceRoster(app: AppStore): VoiceRoster {
  const snapshot = buildVoiceSnapshot(app);
  return {
    channelId: app.voice.currentChannelId ?? null,
    channelName: snapshot.channelName,
    members: snapshot.members.map(({ userId, name, avatarUrl }) => ({
      userId,
      name,
      avatarUrl
    }))
  };
}

export const OverlayBridge = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const { t, i18n } = useTranslation("chat");
  const navigate = useNavigate();
  const { toggleMute, toggleDeafen, disconnect } = useVoiceControls();
  const uiDensity = app.settings?.uiDensity ?? "default";
  const { enabled, hotkey, voiceMembers, voiceNames, voiceAvatarSize } =
    app.overlay;

  const runActionRef = useRef<(action: OverlayAction) => void>(() => {});
  runActionRef.current = (action) => {
    switch (action.type) {
      case "toggleMute":
        toggleMute();
        return;
      case "toggleDeafen":
        toggleDeafen();
        return;
      case "disconnect":
        disconnect();
        return;
      case "openApp":
      case "close":
        return;
      case "openMessage":
        openChannelMessage(app, navigate, action.channelId, action.messageId);
        return;
      case "sendMessage": {
        const channel = app.channels.get(action.channelId);
        if (!channel) return;
        void channel
          .sendMessage({
            content: action.content,
            nonce: Snowflake.generate()
          })
          .catch(() => {});
        return;
      }
    }
  };

  useEffect(() => {
    if (!isElectron) return;

    return reaction(
      () => buildVoiceSnapshot(app),
      (snapshot) => window.api.overlay.sendVoice(snapshot),
      {
        fireImmediately: true,
        equals: comparer.structural
      }
    );
  }, [app]);

  useEffect(() => {
    if (!isElectron) return;

    window.api.overlay.sendTheme({
      theme: JSON.parse(JSON.stringify(theme)),
      uiDensity
    });
  }, [theme, uiDensity]);

  useEffect(() => {
    if (!isElectron) return;

    return reaction(
      () => buildVoiceRoster(app),
      (roster, previousRoster) => {
        const selfId = app.account?.id;
        if (
          !roster.channelId ||
          roster.channelId !== previousRoster?.channelId ||
          !previousRoster.members.some((member) => member.userId === selfId)
        )
          return;
        if (!app.overlay.enabled || !app.overlay.voiceActivityToasts) return;

        const previousIds = new Set(
          previousRoster.members.map((member) => member.userId)
        );
        const currentIds = new Set(
          roster.members.map((member) => member.userId)
        );
        const changes = [
          ...roster.members
            .filter((member) => !previousIds.has(member.userId))
            .map((member) => ({
              member,
              key: "chat:toast.joinedVoice" as const
            })),
          ...previousRoster.members
            .filter((member) => !currentIds.has(member.userId))
            .map((member) => ({ member, key: "chat:toast.leftVoice" as const }))
        ];

        for (const { member, key } of changes) {
          if (member.userId === selfId) continue;
          sendOverlayToast({
            id: `voice-${member.userId}-${Date.now()}`,
            authorName: member.name,
            location: roster.channelName,
            body: i18n.t(key),
            avatarUrl: member.avatarUrl,
            channelId: roster.channelId,
            messageId: null
          });
        }
      },
      { equals: comparer.structural }
    );
  }, [app, i18n]);

  useEffect(() => {
    if (!isElectron) return;

    const loadReaction = reaction(
      () =>
        app.overlay.enabled ? (resolveOverlayChatChannel(app) ?? null) : null,
      (channel) => void channel?.messages.loadInitial(),
      { fireImmediately: true }
    );

    let renderVersion = 0;
    const chatReaction = reaction(
      () => buildOverlayChatSource(app),
      (source) => {
        const version = ++renderVersion;
        void renderOverlayChatSnapshot(app, source).then((snapshot) => {
          if (version === renderVersion) window.api.overlay.sendChat(snapshot);
        });
      },
      { fireImmediately: true, equals: comparer.structural }
    );

    return () => {
      loadReaction();
      chatReaction();
    };
  }, [app]);

  useEffect(() => {
    if (!isElectron) return;

    window.api.overlay.sendLabels({
      openChannel: t("toast.openChannel"),
      mute: t("voice.controls.mute"),
      unmute: t("voice.controls.unmute"),
      deafen: t("voice.controls.deafen"),
      undeafen: t("voice.controls.undeafen"),
      disconnect: t("voice.connection.disconnect"),
      pin: t("overlay.pin"),
      unpin: t("overlay.unpin"),
      widgetVoice: t("overlay.widgets.voice"),
      widgetStatus: t("overlay.widgets.status"),
      widgetChat: t("overlay.widgets.chat"),
      widgetNotifications: t("overlay.widgets.notifications"),
      widgetSettings: t("overlay.widgetSettings"),
      opacity: t("overlay.opacity"),
      moveWidget: t("overlay.moveWidget"),
      openApp: t("overlay.openApp"),
      close: t("overlay.close")
    });
  }, [t, i18n.language]);

  useEffect(() => {
    if (!isElectron) return;

    window.api.overlay.sendSettings({
      enabled: enabled && isOverlaySupported,
      accelerator: toElectronAccelerator(hotkey) ?? "",
      voice: {
        members: voiceMembers,
        names: voiceNames,
        avatarSize: voiceAvatarSize
      }
    });
  }, [enabled, hotkey, voiceMembers, voiceNames, voiceAvatarSize]);

  useEffect(() => {
    if (!isElectron) return;
    return window.api.overlay.onAction((action) =>
      runActionRef.current(action)
    );
  }, []);

  return null;
});
