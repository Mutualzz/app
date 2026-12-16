import type { SettingsLocation } from "@components/Settings/Settings.types";
import { Stack } from "@mutualzz/ui-web";
import type { ReactNode } from "react";
import { AppAccessibilitySettings } from "./pages/app/AppAccessibilitySettings";
import { AppActivitySettings } from "./pages/app/AppActivitySettings";
import { AppAppearanceSettings } from "./pages/app/AppAppearanceSettings";
import { AppBlockedUsersSettings } from "./pages/app/AppBlockedUsersSettings";
import { AppConnectionsSettings } from "./pages/app/AppConnectionsSettings";
import { AppDesktopSettings } from "./pages/app/AppDesktopSettings";
import { AppIconSettings } from "./pages/app/AppIconSettings";
import { AppKeybindsSettings } from "./pages/app/AppKeybindsSettings";
import { AppLanguageSettings } from "./pages/app/AppLanguageSettings";
import { AppLayoutSettings } from "./pages/app/AppLayoutSettings";
import { AppMessagesSettings } from "./pages/app/AppMessagesSettings";
import { AppNotificationsSettings } from "./pages/app/AppNotificationsSettings";
import { AppPrivacySettings } from "./pages/app/AppPrivacySettings";
import { AppOverlaySettings } from "./pages/app/AppOverlaySettings";
import { AppRegisteredGamesSettings } from "./pages/app/AppRegisteredGamesSettings";
import { AppScreenShareSettings } from "./pages/app/AppScreenShareSettings";
import { AppVoiceVideoSettings } from "./pages/app/AppVoiceVideoSettings";
import { AppWhatsNewSettings } from "./pages/app/AppWhatsNewSettings";
import { DiscordImportSettings } from "./pages/user/DiscordImportSettings";
import { SpaceProfilesSettings } from "./pages/user/SpaceProfilesSettings";
import { UserAccountSettings } from "./pages/user/UserAccountSettings";
import { UserApplicationsSettings } from "./pages/user/UserApplicationsSettings";
import { ExpressionsSettingsPage } from "@components/Settings/expressions/ExpressionsSettingsPage";
import { ExpressionType } from "@mutualzz/types";
import { UserPasswordSettings } from "./pages/user/UserPasswordSettings";
import { UserProfilePageSettings } from "./pages/user/UserProfilePageSettings";
import { UserCosmeticsSettings } from "./pages/user/UserCosmeticsSettings";
import { UserProfileSettings } from "./pages/user/UserProfileSettings";
import { UserSessionsSettings } from "./pages/user/UserSessionsSettings";

const pages: Record<string, ReactNode> = {
  "profile/avatar": <UserProfileSettings />,
  "profile/page": <UserProfilePageSettings />,
  "profile/cosmetics": <UserCosmeticsSettings />,
  "profile/spaces": <SpaceProfilesSettings />,
  "expressions/emojis": <ExpressionsSettingsPage type={ExpressionType.Emoji} />,
  "expressions/stickers": (
    <ExpressionsSettingsPage type={ExpressionType.Sticker} />
  ),
  "expressions/sounds": <ExpressionsSettingsPage type={ExpressionType.Sound} />,
  account: <UserAccountSettings />,
  "security/password": <UserPasswordSettings />,
  "security/sessions": <UserSessionsSettings />,
  "privacy/general": <AppPrivacySettings />,
  "privacy/activity": <AppActivitySettings />,
  "privacy/blocked": <AppBlockedUsersSettings />,
  "appearance/theme": <AppAppearanceSettings />,
  "appearance/icons": <AppIconSettings />,
  "appearance/layout": <AppLayoutSettings />,
  accessibility: (
    <Stack direction="column" spacing={7.5}>
      <AppAccessibilitySettings />
      <AppLanguageSettings />
    </Stack>
  ),
  "messages/display": <AppMessagesSettings section="display" />,
  "messages/media": <AppMessagesSettings section="media" />,
  "messages/composer": <AppMessagesSettings section="composer" />,
  "notifications/alerts": <AppNotificationsSettings section="alerts" />,
  "notifications/sounds": <AppNotificationsSettings section="sounds" />,
  "voice/voice": <AppVoiceVideoSettings section="voice" />,
  "voice/camera": <AppVoiceVideoSettings section="camera" />,
  "voice/screen-share": <AppScreenShareSettings />,
  "connections/accounts": <AppConnectionsSettings />,
  "connections/discord-import": <DiscordImportSettings />,
  applications: <UserApplicationsSettings />,
  "desktop/general": <AppDesktopSettings />,
  "desktop/keybinds": <AppKeybindsSettings />,
  games: <AppRegisteredGamesSettings />,
  overlay: <AppOverlaySettings />,
  "whats-new": <AppWhatsNewSettings />
};

export const renderUserSettingsPage = ({
  page,
  subcategory
}: SettingsLocation) =>
  pages[subcategory ? `${page.id}/${subcategory.id}` : page.id];
