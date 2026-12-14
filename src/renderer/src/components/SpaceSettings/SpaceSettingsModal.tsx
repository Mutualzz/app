import { SettingsModalFrame } from "@components/Settings/SettingsModalFrame";
import { useAppStore } from "@hooks/useStores";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { PluginConfig } from "./pages/general/minecraftBridge/types";
import { getSpaceSettingsCategories } from "./spaceSettingsCategories";
import { SpaceSettingsFooter } from "./SpaceSettingsFooter";
import { SpaceSettingsIdentity } from "./SpaceSettingsIdentity";
import { SpaceSettingsPage } from "./SpaceSettingsPage";

interface Props {
  space: Space;
  redirectTo?: string;
}

export const SpaceSettingsModal = observer(({ space, redirectTo }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const [freshBridgeConfig, setFreshBridgeConfig] =
    useState<PluginConfig | null>(null);

  return (
    <SettingsModalFrame
      label={t("chrome.spaceSettings")}
      categories={getSpaceSettingsCategories(space, app.account?.id ?? null)}
      initialAddress={redirectTo}
      identity={<SpaceSettingsIdentity space={space} />}
      footer={
        space.ownerId === app.account?.id ? (
          <SpaceSettingsFooter space={space} />
        ) : undefined
      }
      renderPage={(location) => (
        <SpaceSettingsPage
          space={space}
          location={location}
          isOwner={space.ownerId === app.account?.id}
          freshBridgeConfig={freshBridgeConfig}
          onFreshBridgeConfig={setFreshBridgeConfig}
        />
      )}
    />
  );
});
