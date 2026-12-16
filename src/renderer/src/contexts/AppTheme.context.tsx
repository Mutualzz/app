import { usePrefersDark } from "@hooks/usePrefersDark";
import { useAppStore } from "@hooks/useStores";
import {
  extractColors,
  extractPrimaryFontFamily,
  formatColor
} from "@mutualzz/ui-core";
import {
  ThemeProvider,
  type ThemeProviderRef,
  UiLabelsProvider,
  useTheme
} from "@mutualzz/ui-web";
import { Theme } from "@stores/objects/Theme";
import { ensureAppFont } from "@utils/fonts/appFontLoader";
import { loadDefaultAppFonts } from "@utils/fonts/loadDefaultAppFonts";
import { reaction } from "mobx";
import { observer } from "mobx-react-lite";
import { type PropsWithChildren, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";

const fontWaitLimitMs = 150;

const WindowBackgroundSync = () => {
  const { theme } = useTheme();
  const background = theme.colors.background;

  useEffect(() => {
    const solidBackground = extractColors(background)?.[0] ?? background;
    try {
      window.api?.window.setBackgroundColor(
        String(formatColor(solidBackground, { format: "hex" }))
      );
    } catch {
      return;
    }
  }, [background]);

  return null;
};

export const AppTheme = observer(({ children }: PropsWithChildren) => {
  const app = useAppStore();
  const themeProviderRef = useRef<ThemeProviderRef>(null);
  const prefersDark = usePrefersDark();
  const { t, i18n } = useTranslation("common");

  const uiLabels = useMemo(
    () => ({
      closeModal: t("a11y.closeModal"),
      increment: t("a11y.increment"),
      decrement: t("a11y.decrement"),
      showPassword: t("a11y.showPassword"),
      selectPlaceholder: t("select.placeholder"),
      previousMonth: t("datePicker.previousMonth"),
      nextMonth: t("datePicker.nextMonth"),
      previousYear: t("datePicker.previousYear"),
      nextYear: t("datePicker.nextYear"),
      previousYears: t("datePicker.previousYears"),
      nextYears: t("datePicker.nextYears"),
      chooseDate: t("datePicker.chooseDate"),
      chooseTime: t("datePicker.chooseTime"),
      hours: t("datePicker.hours"),
      minutes: t("datePicker.minutes"),
      dayPeriod: t("datePicker.dayPeriod"),
      done: t("datePicker.done"),
      colorSolid: t("colorPicker.solid"),
      colorGradient: t("colorPicker.gradient"),
      colorStop: t("colorPicker.colorStop"),
      addColorStop: t("colorPicker.addColor"),
      removeColorStop: t("colorPicker.removeColor"),
      stopPosition: t("colorPicker.position"),
      gradientAngle: t("colorPicker.angle"),
      pickFromScreen: t("colorPicker.pickFromScreen"),
      themeColors: t("colorPicker.theme"),
      recentColors: t("colorPicker.recent"),
      hue: t("colorPicker.hue"),
      saturation: t("colorPicker.saturation"),
      changeColorFormat: t("colorPicker.changeFormat")
    }),
    [t]
  );

  useEffect(() => {
    void loadDefaultAppFonts();
  }, []);

  useEffect(() => {
    let themeRequest = 0;
    let appliedRevision = app.themes.revision;

    const dispose = reaction(
      () => ({
        userTheme: app.settings?.currentTheme,
        userIcon: app.settings?.currentIcon,
        spaceThemeId: app.needsOnboarding
          ? undefined
          : app.spaces.active?.themeId,
        revision: app.themes.revision
      }),
      ({ userTheme, userIcon, spaceThemeId, revision }) => {
        const request = ++themeRequest;
        const themes = app.themes.all;

        if (userIcon !== app.themes.currentIcon)
          app.themes.setCurrentIcon(userIcon ?? null);

        const pick = (id?: string | null) => {
          const pickedTheme = themes.find((t) => t.id === id);
          if (!pickedTheme || pickedTheme.isRemoved) return undefined;
          return {
            theme: Theme.toEmotion(pickedTheme),
            authorId: pickedTheme.authorId
          };
        };

        const selected = spaceThemeId
          ? pick(spaceThemeId) || pick(userTheme)
          : pick(userTheme);

        if (!selected) {
          if (themeProviderRef.current?.type !== null) {
            themeProviderRef.current?.changeTheme(null);
          }
          return;
        }

        const revisionChanged = revision !== appliedRevision;
        appliedRevision = revision;

        if (
          !revisionChanged &&
          selected.theme.id === themeProviderRef.current?.theme.id
        )
          return;

        const primaryFont = extractPrimaryFontFamily(
          selected.theme.typography.fontFamily
        );
        const fontLoad = ensureAppFont(
          primaryFont ?? selected.theme.typography.fontFamily,
          selected.authorId ?? app.account?.id
        ).catch(() => {
          return;
        });
        const fontWaitLimit = new Promise<void>((resolve) =>
          setTimeout(resolve, fontWaitLimitMs)
        );

        void Promise.race([fontLoad, fontWaitLimit]).then(() => {
          if (request !== themeRequest) return;

          themeProviderRef.current?.changeTheme(selected.theme);
        });
      },
      { fireImmediately: true }
    );

    return () => {
      themeRequest++;
      dispose();
    };
  }, [app, prefersDark]);

  return (
    <ThemeProvider ref={themeProviderRef}>
      <WindowBackgroundSync />
      <UiLabelsProvider labels={uiLabels} locale={i18n.language}>
        {children}
      </UiLabelsProvider>
    </ThemeProvider>
  );
});
