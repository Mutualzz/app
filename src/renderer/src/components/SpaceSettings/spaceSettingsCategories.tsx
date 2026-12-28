import type { SettingsCategoryDefinition } from "@components/Settings/Settings.types";
import { getVisibleSettingsCategories } from "@components/Settings/Settings.utils";
import type { PermissionFlag } from "@mutualzz/bitfield";
import {
  ChartLineIcon,
  ClipboardTextIcon,
  CompassIcon,
  CubeIcon,
  GavelIcon,
  HandshakeIcon,
  InfoIcon,
  PaintBrushIcon,
  PaletteIcon,
  PaperPlaneTiltIcon,
  PlugsConnectedIcon,
  RobotIcon,
  ShieldCheckIcon,
  SignpostIcon,
  SmileyIcon,
  TreeStructureIcon,
  UsersThreeIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";

interface SpaceSettingsContext {
  space: Space;
  accountId: string | null;
}

const hasAny =
  (...permissions: PermissionFlag[]) =>
  ({ space }: SpaceSettingsContext) =>
    !!space.members.me?.hasAnyPermission(permissions);

const definitions: SettingsCategoryDefinition<SpaceSettingsContext>[] = [
  {
    id: "space",
    titleKey: "space:nav.categories.space",
    pages: [
      {
        id: "overview",
        titleKey: "space:nav.pages.overview",
        icon: <InfoIcon weight="fill" />,
        isVisible: hasAny("ManageSpace")
      },
      {
        id: "profile",
        titleKey: "space:nav.pages.profile",
        icon: <PaintBrushIcon weight="fill" />,
        isVisible: hasAny("ManageSpace")
      },
      {
        id: "theme",
        titleKey: "space:nav.pages.theme",
        descriptionKey: "space:theme.description",
        icon: <PaletteIcon weight="fill" />,
        isVisible: hasAny("ManageSpace")
      },
      {
        id: "partner",
        titleKey: "space:nav.pages.partner",
        icon: <HandshakeIcon weight="fill" />,
        isVisible: ({ space, accountId }) =>
          !!accountId && space.ownerId === accountId
      }
    ]
  },
  {
    id: "community",
    titleKey: "space:nav.categories.community",
    pages: [
      {
        id: "community",
        titleKey: "space:nav.pages.communityOverview",
        icon: <UsersThreeIcon weight="fill" />,
        isVisible: hasAny("ManageSpace")
      },
      {
        id: "explore",
        titleKey: "space:nav.pages.discovery",
        icon: <CompassIcon weight="fill" />,
        isVisible: ({ space, accountId }) =>
          !!accountId && space.ownerId === accountId
      }
    ]
  },
  {
    id: "content",
    titleKey: "space:nav.categories.content",
    pages: [
      {
        id: "expressions",
        titleKey: "space:nav.pages.expressions",
        icon: <SmileyIcon weight="fill" />,
        isVisible: hasAny("ManageExpressions", "CreateExpressions"),
        subcategories: [
          { id: "emojis", titleKey: "settings:expressions.emojis" },
          { id: "stickers", titleKey: "settings:expressions.stickers" },
          { id: "sounds", titleKey: "settings:expressions.sounds" }
        ]
      }
    ]
  },
  {
    id: "people",
    titleKey: "space:nav.categories.people",
    pages: [
      {
        id: "roles",
        titleKey: "space:nav.pages.roles",
        icon: (
          <TreeStructureIcon
            weight="fill"
            style={{ transform: "rotate(90deg)" }}
          />
        ),
        isVisible: hasAny("ManageRoles")
      },
      {
        id: "invites",
        titleKey: "space:nav.pages.invites",
        icon: <PaperPlaneTiltIcon weight="fill" />,
        isVisible: hasAny("ManageSpace")
      },
      {
        id: "onboarding",
        titleKey: "space:nav.pages.onboarding",
        icon: <SignpostIcon weight="fill" />,
        isVisible: ({ space }) =>
          !!space.members.me?.hasAllPermissions(["ManageSpace", "ManageRoles"])
      }
    ]
  },
  {
    id: "moderation",
    titleKey: "space:nav.categories.moderation",
    pages: [
      {
        id: "safety",
        titleKey: "space:nav.pages.safety",
        descriptionKey: "space:safety.description",
        icon: <ShieldCheckIcon weight="fill" />,
        isVisible: hasAny("ManageSpace")
      },
      {
        id: "automod",
        titleKey: "space:nav.pages.automod",
        descriptionKey: "space:automod.description",
        icon: <RobotIcon weight="fill" />,
        isVisible: hasAny("ManageSpace")
      },
      {
        id: "bans",
        titleKey: "space:nav.pages.bans",
        descriptionKey: "space:bans.description",
        icon: <GavelIcon weight="fill" />,
        isVisible: hasAny("BanMembers")
      },
      {
        id: "audit-log",
        titleKey: "space:nav.pages.auditLog",
        descriptionKey: "space:auditLog.description",
        icon: <ClipboardTextIcon weight="fill" />,
        isVisible: hasAny("ViewAuditLog")
      },
      {
        id: "insights",
        titleKey: "space:nav.pages.insights",
        descriptionKey: "space:insights.description",
        icon: <ChartLineIcon weight="fill" />,
        isVisible: hasAny("ViewSpaceInsights")
      }
    ]
  },
  {
    id: "integrations",
    titleKey: "space:nav.categories.integrations",
    pages: [
      {
        id: "bots",
        titleKey: "space:nav.pages.bots",
        descriptionKey: "space:bots.description",
        icon: <PlugsConnectedIcon weight="fill" />,
        isVisible: hasAny("ManageSpace")
      },
      {
        id: "minecraft-bridge",
        titleKey: "space:nav.pages.minecraftBridge",
        descriptionKey: "settings:minecraftBridge.intro",
        icon: <CubeIcon weight="fill" />,
        subcategories: [
          {
            id: "servers",
            titleKey: "settings:minecraftBridge.tabs.servers",
            isVisible: hasAny("ManageSpace", "ManageMinecraftBridge")
          },
          {
            id: "players",
            titleKey: "settings:minecraftBridge.tabs.players",
            isVisible: hasAny(
              "ManageSpace",
              "ManageMinecraftBridge",
              "BanMinecraftPlayers"
            )
          }
        ]
      }
    ]
  }
];

export const getSpaceSettingsCategories = (
  space: Space,
  accountId: string | null = null
) => getVisibleSettingsCategories(definitions, { space, accountId });
