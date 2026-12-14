import "@fontsource/rubik/400.css";
import "@fontsource/rubik/500.css";
import "@fontsource/rubik/600.css";
import "@fontsource/rubik/700.css";
import { Global, type Theme } from "@emotion/react";
import {
  applyUiDensity,
  baseDarkTheme,
  baseLightTheme
} from "@mutualzz/ui-core";
import { Stack, ThemeProvider, type ThemeProviderRef } from "@mutualzz/ui-web";
import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import type {
  OverlayAction,
  OverlayChatSnapshot,
  OverlayLabels,
  OverlayThemeSnapshot,
  OverlayToast,
  OverlayVoiceControls,
  OverlayVoiceDisplay,
  OverlayVoiceSnapshot
} from "./types";
import {
  BellIcon,
  ChatCircleIcon,
  MicrophoneSlashIcon,
  SpeakerHighIcon
} from "@phosphor-icons/react";
import { OverlayActionBar } from "./OverlayActionBar";
import {
  clearSavedWidgets,
  OverlayDraggable,
  type OverlayWidgetLabels
} from "./OverlayDraggable";
import { OverlayChatPanel } from "./OverlayChatPanel";
import { hasOverlayStatus, OverlayStatusBadge } from "./OverlayStatusBadge";
import { OverlayToastCard, TOAST_EXIT_MS } from "./OverlayToastCard";
import { OverlayVoiceWidget } from "./OverlayVoiceWidget";

const TOAST_DURATION_MS = 5000;
const DEFAULT_VOICE_DISPLAY: OverlayVoiceDisplay = {
  members: "everyone",
  names: "always",
  avatarSize: "small"
};
const MAX_TOASTS = 3;
const NO_VOICE_CONTROLS: OverlayVoiceControls = {
  muted: false,
  deafened: false,
  spaceMuted: false,
  spaceDeafened: false,
  pushToTalkActive: false
};

function rebuildTheme(received: OverlayThemeSnapshot["theme"]): Theme {
  const baseTheme = received.type === "light" ? baseLightTheme : baseDarkTheme;
  return {
    ...received,
    spacing: baseTheme.spacing,
    breakpoints: baseTheme.breakpoints
  };
}

function OverlayRoot() {
  const themeProviderRef = useRef<ThemeProviderRef>(null);

  useEffect(
    () =>
      window.overlayApi?.onThemeChange(({ theme, uiDensity }) => {
        applyUiDensity(uiDensity);
        themeProviderRef.current?.changeTheme(rebuildTheme(theme));
      }),
    []
  );

  return (
    <ThemeProvider ref={themeProviderRef}>
      <Global
        styles={(theme) => ({
          "*, *::before, *::after": { boxSizing: "border-box" },
          body: {
            fontFamily: theme.typography.fontFamily,
            color: theme.typography.colors.primary
          }
        })}
      />
      <OverlayApp />
    </ThemeProvider>
  );
}

function OverlayApp() {
  const [interactive, setInteractive] = useState(false);
  const [voice, setVoice] = useState<OverlayVoiceSnapshot | null>(null);
  const [chat, setChat] = useState<OverlayChatSnapshot | null>(null);
  const [toasts, setToasts] = useState<OverlayToast[]>([]);
  const [labels, setLabels] = useState<OverlayLabels | null>(null);
  const [leavingToastIds, setLeavingToastIds] = useState<string[]>([]);
  const [voiceDisplay, setVoiceDisplay] = useState(DEFAULT_VOICE_DISPLAY);
  const [positionsVersion, setPositionsVersion] = useState(0);
  const handledResetId = useRef<number | null>(null);

  useEffect(() => window.overlayApi?.onInteractiveChange(setInteractive), []);
  useEffect(() => window.overlayApi?.onVoiceChange(setVoice), []);
  useEffect(() => window.overlayApi?.onChatChange(setChat), []);
  useEffect(() => window.overlayApi?.onLabelsChange(setLabels), []);
  useEffect(
    () =>
      window.overlayApi?.onSettingsChange((settings) => {
        setVoiceDisplay(settings.voice);
      }),
    []
  );
  useEffect(
    () =>
      window.overlayApi?.onResetPositions((resetId) => {
        if (handledResetId.current === resetId) return;
        handledResetId.current = resetId;
        clearSavedWidgets();
        setPositionsVersion((version) => version + 1);
      }),
    []
  );

  const visibleVoiceMembers =
    voice?.members.filter(
      (member) =>
        interactive || voiceDisplay.members === "everyone" || member.speaking
    ) ?? [];

  const inCall = !!voice && voice.members.length > 0;
  const showStatus = inCall && hasOverlayStatus(voice.controls);

  const sendAction = (action: OverlayAction) =>
    window.overlayApi?.sendAction(action);

  const widgetLabels = (
    title: string | undefined
  ): OverlayWidgetLabels | null =>
    labels && {
      title: title ?? "",
      pin: labels.pin,
      unpin: labels.unpin,
      settings: labels.widgetSettings,
      opacity: labels.opacity,
      move: labels.moveWidget
    };
  useEffect(
    () =>
      window.overlayApi?.onToast((toast) => {
        setToasts((current) => [...current, toast].slice(-MAX_TOASTS));
        window.setTimeout(() => {
          setLeavingToastIds((current) => [...current, toast.id]);
        }, TOAST_DURATION_MS - TOAST_EXIT_MS);
        window.setTimeout(() => {
          setToasts((current) =>
            current.filter((existing) => existing.id !== toast.id)
          );
          setLeavingToastIds((current) =>
            current.filter((toastId) => toastId !== toast.id)
          );
        }, TOAST_DURATION_MS);
      }),
    []
  );

  return (
    <>
      {interactive && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.6)"
          }}
        />
      )}
      {interactive && (
        <OverlayActionBar
          controls={voice?.controls ?? NO_VOICE_CONTROLS}
          inCall={inCall}
          labels={labels}
          onAction={sendAction}
        />
      )}
      <OverlayDraggable
        key={`voice-${positionsVersion}`}
        widgetId="voice"
        labels={widgetLabels(labels?.widgetVoice)}
        defaultPinned
        defaultPosition={{ xRatio: 0, yRatio: 0 }}
        interactive={interactive}
        isEmpty={!voice || visibleVoiceMembers.length === 0}
        placeholderIcon={<SpeakerHighIcon size={24} />}
      >
        {voice && (
          <OverlayVoiceWidget
            members={visibleVoiceMembers}
            display={voiceDisplay}
            interactive={interactive}
          />
        )}
      </OverlayDraggable>
      <OverlayDraggable
        key={`status-${positionsVersion}`}
        widgetId="status"
        labels={widgetLabels(labels?.widgetStatus)}
        defaultPinned
        defaultPosition={{ xRatio: 0.5, yRatio: 0.12 }}
        interactive={interactive}
        isEmpty={!showStatus}
        placeholderIcon={<MicrophoneSlashIcon size={24} />}
      >
        {voice && showStatus && (
          <OverlayStatusBadge controls={voice.controls} />
        )}
      </OverlayDraggable>
      <OverlayDraggable
        key={`chat-${positionsVersion}`}
        widgetId="chat"
        labels={widgetLabels(labels?.widgetChat)}
        defaultPinned={false}
        defaultPosition={{ xRatio: 0, yRatio: 0.6 }}
        interactive={interactive}
        isEmpty={!chat?.channelId}
        placeholderIcon={<ChatCircleIcon size={24} />}
      >
        {chat?.channelId && (
          <OverlayChatPanel
            chat={chat}
            interactive={interactive}
            onAction={sendAction}
          />
        )}
      </OverlayDraggable>
      <OverlayDraggable
        key={`toasts-${positionsVersion}`}
        widgetId="toasts"
        labels={widgetLabels(labels?.widgetNotifications)}
        defaultPinned
        defaultPosition={{ xRatio: 1, yRatio: 0 }}
        interactive={interactive}
        isEmpty={toasts.length === 0}
        placeholderIcon={<BellIcon size={24} />}
      >
        <Stack direction="column" spacing={2} width="20rem">
          {toasts.map((toast) => (
            <OverlayToastCard
              key={toast.id}
              toast={toast}
              leaving={leavingToastIds.includes(toast.id)}
              labels={labels}
              onAction={sendAction}
            />
          ))}
        </Stack>
      </OverlayDraggable>
    </>
  );
}

ReactDOM.createRoot(document.getElementById("overlay")!).render(
  <React.StrictMode>
    <OverlayRoot />
  </React.StrictMode>
);
