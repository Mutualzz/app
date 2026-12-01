import { Tooltip } from "@components/Tooltip";
import { createProfileThemeSnapshot } from "@components/Profile/editor/utils/profileEditor.utils";
import { ThemeList } from "@components/ThemeList/ThemeList";
import type { APIProfileTheme } from "@mutualzz/types";
import { Button } from "@components/Button";
import { Popover, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { ProhibitIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface SwatchProps {
  label: string;
  selected: boolean;
  background: string;
  accent?: string;
  onClick: () => void;
  children?: ReactNode;
}

const ThemeSwatch = ({
  label,
  selected,
  background,
  accent,
  onClick,
  children
}: SwatchProps) => {
  const { theme } = useTheme();

  return (
    <Tooltip content={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        onClick={onClick}
        css={{
          width: 32,
          height: 32,
          padding: 0,
          borderRadius: "50%",
          border: `1px solid ${theme.colors.neutral}`,
          background,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          outline: selected ? `2px solid ${theme.colors.primary}` : undefined,
          outlineOffset: 2
        }}
      >
        {accent && (
          <span
            css={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: accent
            }}
          />
        )}
        {children}
      </button>
    </Tooltip>
  );
};

interface Props {
  value: APIProfileTheme | null;
  onChange: (theme: APIProfileTheme | null) => void;
}

const POPOVER_WIDTH = 300;

export const ProfileThemePicker = observer(({ value, onChange }: Props) => {
  const { t } = useTranslation("settings");
  const [open, setOpen] = useState(false);

  const pick = (theme: APIProfileTheme | null) => {
    onChange(theme);
    setOpen(false);
  };

  return (
    <Stack direction="row" alignItems="center" spacing={1}>
      {value ? (
        <ThemeSwatch
          label={value.name}
          selected
          background={String(value.colors.background)}
          accent={String(value.colors.primary)}
          onClick={() => setOpen(true)}
        />
      ) : (
        <ThemeSwatch
          label={t("profile.inspector.appearance.noTheme")}
          selected={false}
          background="transparent"
          onClick={() => setOpen(true)}
        >
          <ProhibitIcon size={16} />
        </ThemeSwatch>
      )}
      <Typography
        level="body-sm"
        css={{
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap"
        }}
      >
        {value?.name ?? t("profile.inspector.appearance.noTheme")}
      </Typography>
      <Popover
        placement="right"
        align="start"
        isOpen={open}
        onOpenChange={setOpen}
        closeOnClickOutside
        surfaceRole="popout"
        elevation={8}
        p={1.5}
        width={POPOVER_WIDTH}
        css={{ width: POPOVER_WIDTH }}
        trigger={
          <Button size="sm" color="neutral">
            {t("profile.inspector.appearance.changeTheme")}
          </Button>
        }
      >
        <ThemeList
          height={320}
          selectedId={value?.sourceId ?? null}
          onSelect={(theme) => pick(createProfileThemeSnapshot(theme))}
          noneLabel={t("profile.inspector.appearance.noTheme")}
          onSelectNone={() => pick(null)}
        />
      </Popover>
    </Stack>
  );
});
