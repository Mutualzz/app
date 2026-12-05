import { IconButton } from "@components/IconButton";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { ThemeList } from "@components/ThemeList/ThemeList";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APISpace, APITheme } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { MagnifyingGlassIcon, PaletteIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";

interface SpaceThemeSettingsProps {
  space: Space;
}

export const SpaceThemeSettings = observer(
  ({ space }: SpaceThemeSettingsProps) => {
    const { t } = useTranslation("space");
    const { t: tSettings } = useTranslation("settings");
    const app = useAppStore();
    const { closeAllModals } = useModal();
    const navigate = useNavigate();

    const { data: spaceThemes = [], refetch } = useQuery({
      queryKey: ["space-themes", space.id],
      queryFn: () => app.rest.get<APITheme[]>(`/spaces/${space.id}/themes`),
      enabled: !!space.id
    });

    useEffect(() => {
      if (spaceThemes.length) app.themes.addAll(spaceThemes);
    }, [spaceThemes, app.themes]);

    const { mutate: setThemeId, isPending } = useMutation({
      mutationFn: async (themeId: string | null) => {
        const formData = new FormData();
        formData.append("themeId", themeId ?? "");
        return app.rest.patchFormData<APISpace & { theme?: APITheme | null }>(
          `/spaces/${space.id}`,
          formData
        );
      },
      onSuccess: (data) => {
        space.themeId = data.themeId ?? null;
        space.theme = data.theme ?? null;
        if (data.theme) app.themes.add(data.theme);
        void refetch();
      }
    });

    const activeId = space.themeId ?? null;

    const selectTheme = (themeId: string | null) => {
      if (themeId === activeId || isPending) return;
      setThemeId(themeId);
    };

    return (
      <SettingsCard spacing={2.5}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography level="body-lg" fontWeight="bold">
            {tSettings("appearance.themes")}
          </Typography>
          <Tooltip content={t("theme.createCustom")} placement="top">
            <IconButton
              variant="soft"
              size="sm"
              onClick={() => {
                app.themeCreator.setSpaceId(space.id);
                app.themeCreator.resetToBaseTheme();
                closeAllModals();
                navigate({ to: "/theme-creator" });
              }}
            >
              <PaletteIcon weight="fill" />
            </IconButton>
          </Tooltip>
          <Tooltip
            content={tSettings("appearance.browseThemes")}
            placement="top"
          >
            <IconButton
              variant="soft"
              size="sm"
              onClick={() => {
                app.themeCreator.setSpaceId(space.id);
                app.themeCreator.resetToBaseTheme();
                app.themeCreator.setStartPage("library");
                closeAllModals();
                navigate({ to: "/theme-creator" });
              }}
            >
              <MagnifyingGlassIcon weight="bold" />
            </IconButton>
          </Tooltip>
        </Stack>
        <ThemeList
          spaceId={space.id}
          selectedId={activeId}
          onSelect={(theme) => selectTheme(theme.id)}
          noneLabel={t("theme.clear")}
          onSelectNone={() => selectTheme(null)}
          customLabel={t("theme.spaceThemes")}
          customEmptyLabel={t("theme.noCustomThemes")}
        />
      </SettingsCard>
    );
  }
);
