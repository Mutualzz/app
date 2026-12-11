import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  CompassIcon,
  PlusCircleIcon,
  StackIcon,
  TextAlignJustifyIcon,
  UserCircleIcon
} from "@phosphor-icons/react";
import type { CosmeticCreatorPage } from "@stores/CosmeticCreator.store";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

const ITEMS: { page: CosmeticCreatorPage; icon: ReactNode }[] = [
  { page: "yours", icon: <UserCircleIcon weight="fill" /> },
  { page: "new", icon: <PlusCircleIcon weight="fill" /> },
  { page: "library", icon: <CompassIcon weight="fill" /> },
  { page: "details", icon: <TextAlignJustifyIcon weight="fill" /> },
  { page: "layers", icon: <StackIcon weight="fill" /> }
];

export const CosmeticCreatorRail = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { currentPage, panelOpen, togglePage } = app.cosmeticCreator;

  return (
    <Paper
      flexShrink={0}
      width={76}
      height="100%"
      direction="column"
      alignItems="center"
      spacing={1.25}
      px={0.5}
      py={1}
      borderRadius={12}
      variant="elevation"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
    >
      {ITEMS.map((item) => {
        const active = panelOpen && currentPage === item.page;
        const label = t(`cosmeticCreator.pages.${item.page}`);

        return (
          <Stack
            key={item.page}
            direction="column"
            alignItems="center"
            spacing={0.25}
            onClick={() => togglePage(item.page)}
            css={{ cursor: "pointer", userSelect: "none" }}
          >
            <IconButton
              size="md"
              variant={active ? "soft" : "plain"}
              color={active ? "primary" : undefined}
              aria-pressed={active}
              aria-label={label}
            >
              {item.icon}
            </IconButton>
            <Typography
              level="body-xs"
              fontWeight={active ? 700 : 500}
              textColor={active ? "primary" : "muted"}
              textAlign="center"
              css={{ fontSize: 11 }}
            >
              {label}
            </Typography>
          </Stack>
        );
      })}
    </Paper>
  );
});
