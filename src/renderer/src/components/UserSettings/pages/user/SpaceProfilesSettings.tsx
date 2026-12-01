import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const SpaceProfilesSettings = observer(() => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const navigate = useNavigate();
  const { closeModal } = useModal();
  const spaces = app.spaces.positioned;

  const openSpaceProfile = (spaceId: string) => {
    closeModal();
    navigate({ to: "/profile", search: { spaceId } });
  };

  return (
    <SettingsCard>
      {spaces.length === 0 ? (
        <Typography level="body-sm" textColor="muted">
          {t("spaceProfile.noSpaces")}
        </Typography>
      ) : (
        <Stack direction="column" spacing={3}>
          {spaces.map((space) => (
            <Stack
              key={space.id}
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={3}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={3}
                minWidth={0}
              >
                <SpaceIcon space={space} size={32} />
                <Typography
                  level="body-sm"
                  fontWeight={500}
                  css={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                >
                  {space.name}
                </Typography>
              </Stack>
              <Button
                size="sm"
                color="neutral"
                onClick={() => openSpaceProfile(space.id)}
              >
                {t("spaceProfile.openInEditor")}
              </Button>
            </Stack>
          ))}
        </Stack>
      )}
    </SettingsCard>
  );
});
