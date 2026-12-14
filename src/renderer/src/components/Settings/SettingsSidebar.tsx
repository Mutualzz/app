import { mixTransparent, typographyColorVar } from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { type ReactNode, useId } from "react";
import { useTranslation } from "react-i18next";
import { useSettings } from "./Settings.context";
import type { SettingsCategory } from "./Settings.types";
import { SettingsNavItem } from "./SettingsNavItem";

interface Props {
  label: string;
  identity: ReactNode;
  footer?: ReactNode;
  fullWidth?: boolean;
}

interface NavGroupProps {
  category: SettingsCategory;
  onNavigate: (address: string) => void;
}

export const SETTINGS_SIDEBAR_WIDTH = 264;

const NavGroup = ({ category, onNavigate }: NavGroupProps) => {
  const { t } = useTranslation();
  const { location } = useSettings();
  const titleId = useId();

  return (
    <Stack
      role="group"
      aria-labelledby={category.titleKey ? titleId : undefined}
      direction="column"
      spacing={0.25}
    >
      {category.titleKey && (
        <Typography
          id={titleId}
          level="label-xs"
          textColor="muted"
          px={1}
          pb={0.75}
        >
          {t(category.titleKey)}
        </Typography>
      )}
      {category.pages.map((page) => (
        <SettingsNavItem
          key={page.id}
          page={page}
          active={location?.page.id === page.id}
          activeSubcategoryId={location?.subcategory?.id}
          onNavigate={onNavigate}
        />
      ))}
    </Stack>
  );
};

const dividerLine = `1px solid ${mixTransparent(typographyColorVar("primary"), 12)}`;

export const SettingsSidebar = ({
  label,
  identity,
  footer,
  fullWidth
}: Props) => {
  const { categories, navigate } = useSettings();

  return (
    <Stack
      direction="column"
      flexShrink={0}
      width={fullWidth ? "100%" : SETTINGS_SIDEBAR_WIDTH}
      height="100%"
      minHeight={0}
      css={{ borderRight: fullWidth ? "none" : dividerLine }}
    >
      <Stack direction="column" flexShrink={0} p={1.5} pb={0}>
        {identity}
      </Stack>
      <nav
        aria-label={label}
        css={(theme) => ({
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          padding: theme.spacing(3),
          display: "flex",
          flexDirection: "column",
          gap: theme.spacing(4.5)
        })}
      >
        {categories.map((category) => (
          <NavGroup
            key={category.id}
            category={category}
            onNavigate={navigate}
          />
        ))}
      </nav>
      {footer && (
        <Stack
          direction="column"
          flexShrink={0}
          p={1.5}
          spacing={0.5}
          css={{
            borderTop: dividerLine
          }}
        >
          {footer}
        </Stack>
      )}
    </Stack>
  );
};
