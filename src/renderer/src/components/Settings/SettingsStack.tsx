import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "./Settings.context";
import type { SettingsLocation } from "./Settings.types";
import { useSettingsScrollParent } from "./SettingsScroll.context";

interface Props {
  location: SettingsLocation;
  renderPage: (location: SettingsLocation) => ReactNode;
}

const ACTIVE_OFFSET = 96;
const SECTION_DIVIDER_SPACE = 6;
const UNLOCK_EVENTS = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

const getSections = (scrollParent: HTMLElement) => [
  ...scrollParent.querySelectorAll<HTMLElement>("[data-settings-section]")
];

export const SettingsStack = observer(({ location, renderPage }: Props) => {
  const { t } = useTranslation();
  const { scrollRequest, trackSubcategory } = useSettings();
  const scrollParent = useSettingsScrollParent();
  const reduceMotion = usePrefersReducedMotion();
  const reduceMotionRef = useRef(reduceMotion);
  const isLockedRef = useRef(false);
  const settledParentRef = useRef<HTMLElement | null>(null);
  const { page } = location;

  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
  }, [reduceMotion]);

  useEffect(() => {
    if (!scrollParent) return;

    const isFirstScroll = settledParentRef.current !== scrollParent;
    settledParentRef.current = scrollParent;
    if (!scrollRequest) return;

    const sections = getSections(scrollParent);
    const index = sections.findIndex(
      (section) => section.dataset.settingsSection === scrollRequest.id
    );
    if (index === -1) return;

    isLockedRef.current = true;
    scrollParent.scrollTo({
      top: index === 0 ? 0 : sections[index].offsetTop,
      behavior: isFirstScroll || reduceMotionRef.current ? "instant" : "smooth"
    });
  }, [scrollRequest, scrollParent]);

  useEffect(() => {
    if (!scrollParent) return;

    const unlock = () => {
      isLockedRef.current = false;
    };

    const handleScroll = () => {
      if (isLockedRef.current) return;

      const sections = getSections(scrollParent);
      const isAtEnd =
        scrollParent.scrollTop + scrollParent.clientHeight >=
        scrollParent.scrollHeight - 2;
      const current = isAtEnd
        ? sections.at(-1)
        : (sections.findLast(
            (section) =>
              section.offsetTop <= scrollParent.scrollTop + ACTIVE_OFFSET
          ) ?? sections.at(0));

      if (current?.dataset.settingsSection)
        trackSubcategory(current.dataset.settingsSection);
    };

    scrollParent.addEventListener("scroll", handleScroll, { passive: true });
    for (const eventName of UNLOCK_EVENTS)
      scrollParent.addEventListener(eventName, unlock, { passive: true });

    return () => {
      scrollParent.removeEventListener("scroll", handleScroll);
      for (const eventName of UNLOCK_EVENTS)
        scrollParent.removeEventListener(eventName, unlock);
    };
  }, [scrollParent, trackSubcategory]);

  return (
    <>
      {page.subcategories.map((subcategory, index) => {
        const titleId = `settings-section-${page.id}-${subcategory.id}`;

        return (
          <section
            key={subcategory.id}
            data-settings-section={subcategory.id}
            aria-labelledby={titleId}
            css={(theme) => ({
              display: "flex",
              flexDirection: "column",
              gap: theme.spacing(3),
              ...(index > 0 && {
                marginTop: theme.spacing(SECTION_DIVIDER_SPACE),
                paddingTop: theme.spacing(SECTION_DIVIDER_SPACE),
                borderTop: `1px solid ${mixTransparent(typographyColorVar("primary"), 12)}`
              })
            })}
          >
            <Stack direction="column" spacing={0.5}>
              <Typography id={titleId} level="title-md" fontWeight={700}>
                {t(subcategory.titleKey)}
              </Typography>
              {subcategory.descriptionKey && (
                <Typography level="body-sm" textColor="muted">
                  {t(subcategory.descriptionKey)}
                </Typography>
              )}
            </Stack>
            {renderPage({ ...location, subcategory })}
          </section>
        );
      })}
    </>
  );
});
