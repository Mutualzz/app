import type {
  SettingsAddressAliases,
  SettingsCategoryDefinition
} from "@components/Settings/Settings.types";
import { getVisibleSettingsCategories } from "@components/Settings/Settings.utils";
import {
  BellIcon,
  ChatTextIcon,
  DesktopIcon,
  GameControllerIcon,
  IdentificationCardIcon,
  LinkSimpleIcon,
  LockIcon,
  MicrophoneIcon,
  MonitorPlayIcon,
  PaletteIcon,
  PersonIcon,
  ShieldIcon,
  SmileyIcon,
  SparkleIcon,
  SquaresFourIcon,
  UserGearIcon
} from "@phosphor-icons/react";
import { isElectron } from "@utils/index";
import { isOverlaySupported } from "@utils/overlay";

interface UserSettingsContext {
  isDesktop: boolean;
  isOverlaySupported: boolean;
}

const definitions: SettingsCategoryDefinition<UserSettingsContext>[] = [
  {
    id: "identity",
    titleKey: "settings:nav.identity",
    pages: [
      {
        id: "profile",
        titleKey: "settings:pages.profile",
        icon: <IdentificationCardIcon weight="fill" />,
        stacked: true,
        subcategories: [
          { id: "avatar", titleKey: "settings:nav.avatar" },
          { id: "page", titleKey: "settings:profile.profilePage" },
          {
            id: "cosmetics",
            titleKey: "settings:profile.inspector.appearance.cosmetics",
            descriptionKey:
              "settings:profile.inspector.appearance.cosmeticsHint"
          },
          {
            id: "spaces",
            titleKey: "space:spaceProfile.settingsTitle",
            descriptionKey: "space:spaceProfile.description"
          }
        ]
      },
      {
        id: "expressions",
        titleKey: "settings:pages.expressions",
        icon: <SmileyIcon weight="fill" />,
        subcategories: [
          { id: "emojis", titleKey: "settings:expressions.emojis" },
          { id: "stickers", titleKey: "settings:expressions.stickers" },
          { id: "sounds", titleKey: "settings:expressions.sounds" }
        ]
      }
    ]
  },
  {
    id: "account",
    titleKey: "settings:nav.account",
    pages: [
      {
        id: "account",
        titleKey: "settings:pages.myAccount",
        icon: <UserGearIcon weight="fill" />
      },
      {
        id: "security",
        titleKey: "settings:nav.security",
        icon: <LockIcon weight="fill" />,
        stacked: true,
        subcategories: [
          { id: "password", titleKey: "settings:account.password" },
          {
            id: "sessions",
            titleKey: "settings:pages.sessions",
            descriptionKey: "settings:account.activeSessionsDescription"
          }
        ]
      },
      {
        id: "privacy",
        titleKey: "settings:pages.privacy",
        icon: <ShieldIcon weight="fill" />,
        stacked: true,
        subcategories: [
          { id: "general", titleKey: "settings:privacy.title" },
          { id: "activity", titleKey: "settings:nav.activity" },
          { id: "blocked", titleKey: "settings:privacy.blockedUsers" }
        ]
      }
    ]
  },
  {
    id: "look-and-feel",
    titleKey: "settings:nav.lookAndFeel",
    pages: [
      {
        id: "appearance",
        titleKey: "settings:pages.appearance",
        icon: <PaletteIcon weight="fill" />,
        subcategories: [
          { id: "theme", titleKey: "settings:appearance.themes" },
          { id: "icons", titleKey: "settings:appearance.icons" },
          { id: "layout", titleKey: "settings:layout.title" }
        ]
      },
      {
        id: "accessibility",
        titleKey: "settings:nav.accessibilityAndLanguage",
        icon: <PersonIcon weight="fill" />
      }
    ]
  },
  {
    id: "communication",
    titleKey: "settings:nav.communication",
    pages: [
      {
        id: "messages",
        titleKey: "settings:pages.messages",
        icon: <ChatTextIcon weight="fill" />,
        stacked: true,
        subcategories: [
          { id: "display", titleKey: "settings:textAndChat.displayTitle" },
          { id: "media", titleKey: "settings:textAndChat.mediaTitle" },
          { id: "composer", titleKey: "settings:composer.title" }
        ]
      },
      {
        id: "notifications",
        titleKey: "settings:pages.notifications",
        icon: <BellIcon weight="fill" />,
        stacked: true,
        subcategories: [
          { id: "alerts", titleKey: "settings:nav.alerts" },
          {
            id: "sounds",
            titleKey: "settings:notifications.soundsTitle",
            descriptionKey: "settings:notifications.soundsDescription"
          }
        ]
      },
      {
        id: "voice",
        titleKey: "settings:pages.voiceAndVideo",
        icon: <MicrophoneIcon weight="fill" />,
        stacked: true,
        subcategories: [
          { id: "voice", titleKey: "settings:voice.title" },
          { id: "camera", titleKey: "settings:voice.camera" },
          {
            id: "screen-share",
            titleKey: "settings:notifications.sounds.stream",
            isVisible: ({ isDesktop }) => isDesktop
          }
        ]
      }
    ]
  },
  {
    id: "integrations",
    titleKey: "settings:nav.integrations",
    pages: [
      {
        id: "connections",
        titleKey: "settings:pages.connections",
        icon: <LinkSimpleIcon weight="fill" />,
        subcategories: [
          { id: "accounts", titleKey: "settings:nav.accounts" },
          { id: "discord-import", titleKey: "settings:pages.discordImport" }
        ]
      },
      {
        id: "apps",
        titleKey: "settings:pages.authorizedApps",
        icon: <SquaresFourIcon weight="fill" />
      }
    ]
  },
  {
    id: "desktop",
    titleKey: "settings:categories.desktopSettings",
    pages: [
      {
        id: "desktop",
        titleKey: "settings:desktop.title",
        icon: <DesktopIcon weight="fill" />,
        stacked: true,
        isVisible: ({ isDesktop }) => isDesktop,
        subcategories: [
          { id: "general", titleKey: "settings:nav.general" },
          {
            id: "keybinds",
            titleKey: "settings:pages.keybinds",
            descriptionKey: "settings:keybinds.description"
          }
        ]
      },
      {
        id: "games",
        titleKey: "settings:pages.registeredGames",
        icon: <GameControllerIcon weight="fill" />,
        isVisible: ({ isDesktop }) => isDesktop
      },
      {
        id: "overlay",
        titleKey: "settings:pages.overlay",
        icon: <MonitorPlayIcon weight="fill" />,
        isVisible: (context) => context.isOverlaySupported
      }
    ]
  },
  {
    id: "about",
    titleKey: "settings:about",
    pages: [
      {
        id: "whats-new",
        titleKey: "common:whatsNew.title",
        descriptionKey: "settings:whatsNew.description",
        icon: <SparkleIcon weight="fill" />,
        fullWidth: true
      }
    ]
  }
];

export const userSettingsCategories = getVisibleSettingsCategories(
  definitions,
  { isDesktop: isElectron, isOverlaySupported }
);

export const userSettingsAliases: SettingsAddressAliases = {
  "my-account": "account",
  sessions: "security/sessions",
  voice_and_video: "voice",
  text_and_chat: "messages",
  composer: "messages/composer",
  layout: "appearance/layout",
  language: "accessibility",
  keybinds: "desktop/keybinds",
  "discord-import": "connections/discord-import",
  "registered-games": "games"
};
