import { SettingsCard } from "@components/Settings/SettingsCard";
import { Tooltip } from "@components/Tooltip";
import type { Theme as MzTheme } from "@emotion/react";
import { useAppStore } from "@hooks/useStores";
import { Box, Divider, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CheckIcon, RepeatIcon } from "@phosphor-icons/react";
import { Theme } from "@stores/objects/Theme";
import { getAdaptiveIcon } from "@utils/icons";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ImageBlob,
  VirtualAppearanceGrid
} from "@components/Settings/AppearanceGrid";

interface ThemeWithIcon<T> {
  theme: T;
  icon: string;
}

export const AppIconSettings = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme: currentTheme } = useTheme();

  const iconsRef = useRef<Map<string, ThemeWithIcon<Theme>>>(new Map());
  const [_iconsVersion, setIconsVersion] = useState(0);
  const [adaptiveIcon, setAdaptiveIcon] =
    useState<ThemeWithIcon<MzTheme> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadIcons = async () => {
      const iconMap = new Map<string, ThemeWithIcon<Theme>>();
      await Promise.all(
        app.themes.all.map(async (theme) => {
          const icon = await getAdaptiveIcon(Theme.toEmotion(theme));
          iconMap.set(theme.id, { theme, icon });
        })
      );
      if (!cancelled) {
        iconsRef.current = iconMap;
        setIconsVersion((version) => version + 1);
      }
    };
    loadIcons();
    return () => {
      cancelled = true;
    };
  }, [app.themes.themes.size]);

  useEffect(() => {
    let cancelled = false;
    const setupAdaptive = async () => {
      const icon = await getAdaptiveIcon(currentTheme);
      if (!cancelled) setAdaptiveIcon({ theme: currentTheme, icon });
    };
    setupAdaptive();
    return () => {
      cancelled = true;
    };
  }, [currentTheme]);

  const icons = iconsRef.current;
  const currentIcon = app.themes.currentIcon;

  const defaultIcons = Array.from(icons.values()).filter(
    (icon) => !icon.theme.author
  );
  const userIcons = Array.from(icons.values()).filter(
    (icon) => icon.theme.author
  );

  const handleIconChange = (iconId: string | null) => {
    if (iconId === app.themes.currentIcon) return;
    app.themes.setCurrentIcon(iconId);
    app.settings?.setCurrentIcon(iconId);
  };

  const renderIconBlob =
    (
      iconsArr: ThemeWithIcon<Theme>[],
      currentIcon: string | null,
      currentTheme: MzTheme
    ) =>
    (index: number) => {
      const icon = iconsArr[index];
      return (
        <Tooltip
          key={`${icon.theme.id}-icon`}
          placement="top"
          typographyProps={{ level: "body-sm" }}
          title={t("appearance.themeIcon", { name: icon.theme.name })}
        >
          <Box
            position="relative"
            display="inline-flex"
            width="4rem"
            height="4rem"
          >
            <ImageBlob
              onClick={() => handleIconChange(icon.theme.id)}
              current={icon.theme.id === currentIcon}
              src={icon.icon}
            />
            {icon.theme.id === currentIcon && (
              <Stack
                position="absolute"
                top={-1}
                right={-2}
                alignItems="center"
                border={`2px solid ${currentTheme.colors.surface}`}
                justifyContent="center"
                fontSize="0.75rem"
                width="1.5rem"
                height="1.5rem"
                borderRadius="50%"
                css={{
                  background: currentTheme.colors.primary,
                  pointerEvents: "none"
                }}
              >
                <CheckIcon color={currentTheme.typography.colors.primary} />
              </Stack>
            )}
          </Box>
        </Tooltip>
      );
    };

  const renderAdaptiveIcon = () => (
    <Tooltip
      paperProps={{
        borderRadius: 10
      }}
      typographyProps={{
        level: "body-sm"
      }}
      title={t("appearance.adaptWithCurrentTheme")}
      placement="top"
    >
      <Box position="relative" display="inline-flex" width="4rem" height="4rem">
        <ImageBlob
          current={!currentIcon}
          onClick={() => {
            handleIconChange(null);
          }}
          src={adaptiveIcon?.icon ?? undefined}
        />
        <Stack
          position="absolute"
          top={-1}
          right={-2}
          alignItems="center"
          border={`2px solid ${currentTheme.colors.surface}`}
          justifyContent="center"
          fontSize="0.75rem"
          width="1.5rem"
          height="1.5rem"
          borderRadius="50%"
          css={{
            background: currentTheme.colors.primary,
            pointerEvents: "none"
          }}
        >
          {currentIcon ? (
            <RepeatIcon color={currentTheme.typography.colors.primary} />
          ) : (
            <CheckIcon color={currentTheme.typography.colors.primary} />
          )}
        </Stack>
      </Box>
    </Tooltip>
  );

  if (icons.size === 0) return null;

  return (
    <SettingsCard spacing={2.5}>
      <Stack direction="column" spacing={2.5}>
        <Divider inset="half-start" lineColor="muted">
          <Typography level="body-sm" fontWeight="bold">
            {t("appearance.defaultIcons")}
          </Typography>
        </Divider>
        <VirtualAppearanceGrid
          itemKeys={["adaptive", ...defaultIcons.map((icon) => icon.theme.id)]}
          renderItem={(index) =>
            index === 0
              ? renderAdaptiveIcon()
              : renderIconBlob(
                  defaultIcons,
                  currentIcon,
                  currentTheme
                )(index - 1)
          }
        />
      </Stack>
      {userIcons.length > 0 && (
        <Stack direction="column" spacing={2.5}>
          <Divider inset="half-start" lineColor="muted">
            <Typography level="body-sm" fontWeight="bold">
              {t("appearance.yourIcons")}
            </Typography>
          </Divider>
          <VirtualAppearanceGrid
            itemKeys={userIcons.map((icon) => icon.theme.id)}
            renderItem={renderIconBlob(
              userIcons,
              app.themes.currentIcon,
              currentTheme
            )}
          />
        </Stack>
      )}
    </SettingsCard>
  );
});
