import {
  SettingsActionRow,
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useAppStore } from "@hooks/useStores";
import { uiDensityLabelKey } from "@mutualzz/client";
import { UI_DENSITY_OPTIONS, type UiDensity } from "@mutualzz/types";
import { applyUiDensity } from "@mutualzz/ui-core";
import { Stack } from "@mutualzz/ui-web";
import { applyMessageLayout } from "@utils/messageLayout";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AppLayoutSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const settings = app.settings;

  if (!settings) return null;

  return (
    <Stack spacing={7.5} direction="column">
      <SettingsSection>
        <SettingsSelectField
          title={t("appearance.uiDensity")}
          description={t("appearance.uiDensityDescription")}
          value={settings.uiDensity}
          onChange={(value) => {
            const uiDensity = value as UiDensity;
            applyUiDensity(uiDensity);
            applyMessageLayout(settings.messageDisplay ?? "default", uiDensity);
            settings.patchSettings({ uiDensity });
          }}
          options={UI_DENSITY_OPTIONS.map((value) => ({
            value,
            label: t(uiDensityLabelKey(value))
          }))}
        />

        <SettingsToggleRow
          title={t("appearance.preferEmbossed")}
          checked={settings.preferEmbossed}
          onChange={() => settings.togglePreferEmbossed()}
        />

        <SettingsToggleRow
          title={t("layout.defaultMemberListVisible")}
          description={t("layout.defaultMemberListVisibleDescription")}
          checked={settings.defaultMemberListVisible}
          onChange={(checked) => {
            settings.patchSettings({ defaultMemberListVisible: checked });
            app.setMemberListVisible(checked);
          }}
        />
      </SettingsSection>

      <SettingsSection>
        <SettingsActionRow
          title={t("layout.resetChannelListWidth")}
          description={t("layout.resetChannelListWidthDescription")}
          actionLabel={t("layout.resetChannelListWidthAction")}
          onClick={() => app.resetChannelListWidth()}
        />

        <SettingsActionRow
          title={t("layout.resetDmChannelListWidth")}
          description={t("layout.resetDmChannelListWidthDescription")}
          actionLabel={t("layout.resetDmChannelListWidthAction")}
          onClick={() => app.resetDmChannelListWidth()}
        />

        <SettingsActionRow
          title={t("layout.resetFeedSidebarWidth")}
          description={t("layout.resetFeedSidebarWidthDescription")}
          actionLabel={t("layout.resetFeedSidebarWidthAction")}
          onClick={() => app.resetFeedSidebarWidth()}
        />

        <SettingsActionRow
          title={t("layout.resetCollapsedCategories")}
          description={t("layout.resetCollapsedCategoriesDescription")}
          actionLabel={t("layout.resetCollapsedCategoriesAction")}
          onClick={() => app.resetCollapsedCategories()}
        />

        <SettingsActionRow
          title={t("layout.resetSpaceOrder")}
          description={t("layout.resetSpaceOrderDescription")}
          actionLabel={t("layout.resetSpaceOrderAction")}
          onClick={() => settings.resetSpaceOrder()}
        />
      </SettingsSection>
    </Stack>
  );
});
