import { Button } from "@components/Button";
import { SpaceCreate } from "@components/Space/SpaceCreate";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { DiscordImportSettings } from "@components/UserSettings/pages/user/DiscordImportSettings";
import {
  SettingsActionRow,
  SettingsSection
} from "@components/UserSettings/SettingsField";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  DISCORD_IMPORT_GUILD_EVENT,
  hasPendingDiscordImportGuild
} from "@utils/discordImportReturn";
import { observer } from "mobx-react-lite";
import { type KeyboardEvent, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { OnboardingStepLayout } from "../OnboardingStepLayout";
import { useQuery } from "@tanstack/react-query";
import { type APIDiscoverableSpacesPage } from "@mutualzz/types";
import { SuggestedSpaceRow } from "../SuggestedSpaceRow";

const blockEnterSubmit = (event: KeyboardEvent<HTMLDivElement>) => {
  if (event.key === "Enter" && event.target instanceof HTMLInputElement)
    event.preventDefault();
};

export const SpacesStep = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { openModal } = useModal();
  const [importing, setImporting] = useState(hasPendingDiscordImportGuild);
  const spaces = app.spaces.positioned;

  const { data: discovery } = useQuery({
    queryKey: ["onboarding-discovery-spaces"],
    queryFn: () =>
      app.rest.get<APIDiscoverableSpacesPage>("/discovery/spaces", {
        sort: "members",
        limit: 10
      })
  });

  const suggestedSpaces = (discovery?.spaces ?? [])
    .filter((space) => !app.spaces.get(space.id))
    .slice(0, 5);

  useEffect(() => {
    const showImport = () => setImporting(true);
    window.addEventListener(DISCORD_IMPORT_GUILD_EVENT, showImport);
    return () =>
      window.removeEventListener(DISCORD_IMPORT_GUILD_EVENT, showImport);
  }, []);

  return (
    <OnboardingStepLayout title={t("onboarding.steps.spaces.title")}>
      {importing ? (
        <div onKeyDown={blockEnterSubmit}>
          <Stack direction="column" spacing={4}>
            <DiscordImportSettings embedded />
            <Button
              size="sm"
              variant="plain"
              css={{ alignSelf: "flex-start" }}
              onClick={() => setImporting(false)}
            >
              {t("onboarding.steps.spaces.closeImport")}
            </Button>
          </Stack>
        </div>
      ) : (
        <Stack direction="column" spacing={5}>
          {spaces.length > 0 && (
            <SettingsSection title={t("onboarding.steps.spaces.yourSpaces")}>
              {spaces.map((space) => (
                <Stack
                  key={space.id}
                  direction="row"
                  alignItems="center"
                  spacing={3}
                >
                  <SpaceIcon space={space} size={36} />
                  <Typography fontWeight={600}>{space.name}</Typography>
                </Stack>
              ))}
            </SettingsSection>
          )}
          <SettingsSection>
            <SettingsActionRow
              title={t("auth:onboarding.createSpace.title")}
              description={t("onboarding.steps.spaces.createHint")}
              actionLabel={t("onboarding.steps.spaces.create")}
              onClick={() =>
                openModal("onboarding-create-space", <SpaceCreate stayOnPage />)
              }
            />
            <SettingsActionRow
              title={t("discordImport.importFromDiscord")}
              description={t("onboarding.steps.spaces.importHint")}
              actionLabel={t("onboarding.steps.spaces.import")}
              onClick={() => setImporting(true)}
            />
          </SettingsSection>
          {suggestedSpaces.length > 0 && (
            <SettingsSection title={t("onboarding.steps.spaces.popular")}>
              {suggestedSpaces.map((space) => (
                <SuggestedSpaceRow key={space.id} space={space} />
              ))}
            </SettingsSection>
          )}
        </Stack>
      )}
    </OnboardingStepLayout>
  );
});
