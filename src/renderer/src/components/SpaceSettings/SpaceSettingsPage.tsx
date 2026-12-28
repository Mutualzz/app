import type { SettingsLocation } from "@components/Settings/Settings.types";
import type { Space } from "@stores/objects/Space";
import type { ReactNode } from "react";
import type {
  BridgeTab,
  PluginConfig
} from "./pages/general/minecraftBridge/types";
import { SpaceCommunitySettings } from "./pages/general/SpaceCommunitySettings";
import { SpaceOverviewSettings } from "./pages/general/SpaceOverviewSettings";
import { SpaceMinecraftBridgeSettings } from "./pages/general/SpaceMinecraftBridgeSettings";
import { SpacePartnerSettings } from "./pages/general/SpacePartnerSettings";
import { SpaceDiscoverySettings } from "./pages/general/SpaceDiscoverySettings";
import { SpaceProfileSettings } from "./pages/general/SpaceProfileSettings";
import { SpaceThemeSettings } from "./pages/general/SpaceThemeSettings";
import { SpaceBansSettings } from "./pages/moderation/bans/SpaceBansSettings";
import { SpaceAuditLogSettings } from "./pages/moderation/SpaceAuditLogSettings";
import { SpaceInsightsSettings } from "./pages/moderation/insights/SpaceInsightsSettings";
import { SpaceSafetySettings } from "./pages/moderation/SpaceSafetySettings";
import { SpaceAutoModSettings } from "./pages/moderation/automod/SpaceAutoModSettings";
import { SpaceOnboardingSettings } from "./pages/people/onboarding/SpaceOnboardingSettings";
import { ExpressionsSettingsPage } from "@components/Settings/expressions/ExpressionsSettingsPage";
import { ExpressionType } from "@mutualzz/types";
import { SpaceRolesSettings } from "./pages/people/roles/SpaceRolesSettings";
import { SpaceBotsSettings } from "./pages/integrations/SpaceBotsSettings";
import { SpaceInvitesSettings } from "./pages/people/SpaceInvitesSettings";

interface Props {
  space: Space;
  location: SettingsLocation;
  isOwner: boolean;
  freshBridgeConfig: PluginConfig | null;
  onFreshBridgeConfig: (config: PluginConfig | null) => void;
}

export const SpaceSettingsPage = ({
  space,
  location: { page, subcategory },
  isOwner,
  freshBridgeConfig,
  onFreshBridgeConfig
}: Props) => {
  const renderBridge = (tab: BridgeTab) => (
    <SpaceMinecraftBridgeSettings
      spaceId={space.id}
      tab={tab}
      freshConfig={freshBridgeConfig}
      onFreshConfig={onFreshBridgeConfig}
    />
  );

  const pages: Record<string, () => ReactNode> = {
    overview: () => <SpaceOverviewSettings space={space} />,
    profile: () => <SpaceProfileSettings space={space} />,
    community: () => <SpaceCommunitySettings space={space} />,
    partner: () => (isOwner ? <SpacePartnerSettings space={space} /> : null),
    explore: () => (isOwner ? <SpaceDiscoverySettings space={space} /> : null),
    theme: () => <SpaceThemeSettings space={space} />,
    "expressions/emojis": () => (
      <ExpressionsSettingsPage type={ExpressionType.Emoji} space={space} />
    ),
    "expressions/stickers": () => (
      <ExpressionsSettingsPage type={ExpressionType.Sticker} space={space} />
    ),
    "expressions/sounds": () => (
      <ExpressionsSettingsPage type={ExpressionType.Sound} space={space} />
    ),
    roles: () => <SpaceRolesSettings space={space} />,
    invites: () => <SpaceInvitesSettings space={space} />,
    onboarding: () => <SpaceOnboardingSettings space={space} />,
    safety: () => <SpaceSafetySettings space={space} />,
    automod: () => <SpaceAutoModSettings space={space} />,
    bans: () => <SpaceBansSettings space={space} />,
    "audit-log": () => <SpaceAuditLogSettings space={space} />,
    insights: () => <SpaceInsightsSettings space={space} />,
    bots: () => <SpaceBotsSettings space={space} />,
    "minecraft-bridge/servers": () => renderBridge("servers"),
    "minecraft-bridge/players": () => renderBridge("players")
  };

  const address = subcategory ? `${page.id}/${subcategory.id}` : page.id;

  return pages[address]?.();
};
