import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useModalItem } from "@contexts/ModalItem.context";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ListIcon, XIcon } from "@phosphor-icons/react";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "./Settings.context";
import type { SettingsLocation } from "./Settings.types";
import { isStackedPage } from "./Settings.utils";
import { SettingsScrollContext } from "./SettingsScroll.context";
import { SettingsStack } from "./SettingsStack";
import { SettingsUnsavedBar } from "./SettingsUnsavedBar";

interface Props {
  sidebar?: ReactNode;
  renderPage: (location: SettingsLocation) => ReactNode;
}

interface ScrollArea {
  address: string;
  element: HTMLElement;
}

export const SettingsContent = ({ sidebar, renderPage }: Props) => {
  const { t } = useTranslation();
  const { requestClose } = useModalItem();
  const { location, navOpen, setNavOpen } = useSettings();
  const [scrollArea, setScrollArea] = useState<ScrollArea | null>(null);
  const showSidebar = !!sidebar && navOpen;

  const page = location?.page;
  const isStacked = !!page && isStackedPage(page);
  const subcategory =
    page && !isStacked && page.subcategories.length > 1
      ? location.subcategory
      : null;
  const descriptionKey =
    (isStacked ? undefined : location?.subcategory?.descriptionKey) ??
    page?.descriptionKey;
  const address = isStacked
    ? page.id
    : [page?.id, location?.subcategory?.id].join("/");
  const scrollParent =
    scrollArea?.address === address ? scrollArea.element : null;

  const registerScrollArea = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) setScrollArea({ address, element });
    },
    [address]
  );

  useEffect(() => {
    if (showSidebar || document.activeElement !== document.body) return;
    scrollParent?.focus();
  }, [showSidebar, scrollParent]);

  return (
    <Stack direction="column" flex={1} minWidth={0} height="100%" minHeight={0}>
      <Stack
        direction="row"
        alignItems="center"
        flexShrink={0}
        spacing={1.5}
        px={3}
        py={2}
      >
        {sidebar && (
          <Tooltip content={t("settings:title")}>
            <IconButton
              size="sm"
              aria-label={t("settings:title")}
              aria-expanded={navOpen}
              onClick={() => setNavOpen(!navOpen)}
            >
              <ListIcon />
            </IconButton>
          </Tooltip>
        )}
        <Stack direction="column" flex={1} minWidth={0} spacing={0.25}>
          <Typography level="title-md" fontWeight={700}>
            {subcategory && page ? (
              <>
                <Typography level="title-md" textColor="muted" fontWeight={500}>
                  {t(page.titleKey)}
                  {" / "}
                </Typography>
                {t(subcategory.titleKey)}
              </>
            ) : (
              page && t(page.titleKey)
            )}
          </Typography>
          {descriptionKey && (
            <Typography level="body-sm" textColor="muted">
              {t(descriptionKey)}
            </Typography>
          )}
        </Stack>
        <Tooltip content={t("common:close")}>
          <IconButton
            size="sm"
            aria-label={t("common:close")}
            onClick={requestClose}
          >
            <XIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      <div
        key={address}
        ref={registerScrollArea}
        tabIndex={-1}
        css={{
          flex: 1,
          minHeight: 0,
          display: showSidebar ? "none" : "flex",
          flexDirection: "column",
          position: "relative",
          overflowY: "auto",
          outline: "none"
        }}
      >
        <Stack
          direction="column"
          flex="1 0 auto"
          width="100%"
          height={page?.fullWidth ? "100%" : undefined}
          minHeight={0}
          px={page?.fullWidth ? 0 : 3}
          pb={page?.fullWidth ? 0 : 3}
        >
          <SettingsScrollContext value={scrollParent}>
            {location &&
              (isStacked ? (
                <SettingsStack location={location} renderPage={renderPage} />
              ) : (
                renderPage(location)
              ))}
          </SettingsScrollContext>
        </Stack>
      </div>
      {!showSidebar && <SettingsUnsavedBar />}

      {showSidebar && (
        <Stack direction="column" flex={1} minHeight={0}>
          {sidebar}
        </Stack>
      )}
    </Stack>
  );
};
