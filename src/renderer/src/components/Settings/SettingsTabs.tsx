import type { CSSObject } from "@emotion/react";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { Stack, useTheme } from "@mutualzz/ui-web";
import { type KeyboardEvent, type ReactNode, useRef } from "react";

export interface SettingsTab<TId extends string> {
  id: TId;
  label: ReactNode;
  badge?: ReactNode;
}

interface Props<TId extends string> {
  label: string;
  tabs: SettingsTab<TId>[];
  current: TId;
  onChange: (id: TId) => void;
  variant?: "pill" | "underline";
}

const tabStyles: CSSObject = {
  appearance: "none",
  border: "none",
  borderRadius: 9,
  fontFamily: "inherit",
  fontSize: 14,
  cursor: "pointer",
  transition: "background-color 0.12s ease, color 0.12s ease",
  "&:focus-visible": {
    outline: `2px solid ${themeColorVar("primary")}`,
    outlineOffset: 2
  }
};

export const SettingsTabs = <TId extends string>({
  label,
  tabs,
  current,
  onChange,
  variant = "pill"
}: Props<TId>) => {
  const { theme } = useTheme();
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;

    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.id === current);
    const nextIndex = (index + step + tabs.length) % tabs.length;
    onChange(tabs[nextIndex].id);
    listRef.current
      ?.querySelectorAll<HTMLButtonElement>("[role=tab]")
      [nextIndex]?.focus();
  };

  return (
    <Stack
      ref={listRef}
      role="tablist"
      aria-label={label}
      direction="row"
      flexWrap="wrap"
      spacing={variant === "underline" ? 5 : 1}
      borderBottom={
        variant === "underline"
          ? `1px solid ${mixTransparent(typographyColorVar("primary"), 12)}`
          : undefined
      }
      onKeyDown={handleKeyDown}
    >
      {tabs.map((tab) => {
        const selected = tab.id === current;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            css={
              variant === "underline"
                ? {
                    ...tabStyles,
                    display: "flex",
                    alignItems: "center",
                    gap: theme.spacing(1.5),
                    borderRadius: 0,
                    padding: `${theme.spacing(2)} 0`,
                    marginBottom: -1,
                    fontWeight: 600,
                    background: "transparent",
                    color: selected
                      ? themeColorVar("primary")
                      : typographyColorVar("secondary"),
                    borderBottom: `2px solid ${
                      selected ? themeColorVar("primary") : "transparent"
                    }`,
                    "&:hover": {
                      color: selected
                        ? themeColorVar("primary")
                        : typographyColorVar("primary")
                    }
                  }
                : {
                    ...tabStyles,
                    padding: `${theme.spacing(1.75)} ${theme.spacing(3.5)}`,
                    fontWeight: selected ? 700 : 500,
                    color: typographyColorVar(
                      selected ? "primary" : "secondary"
                    ),
                    backgroundColor: selected
                      ? mixTransparent(themeColorVar("primary"), 22)
                      : "transparent",
                    "&:hover": {
                      backgroundColor: selected
                        ? mixTransparent(themeColorVar("primary"), 22)
                        : mixTransparent(typographyColorVar("primary"), 8)
                    }
                  }
            }
          >
            {tab.label}
            {tab.badge != null && (
              <span
                css={{
                  padding: `0 ${theme.spacing(1.5)}`,
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 600,
                  lineHeight: "18px",
                  color: typographyColorVar("primary"),
                  backgroundColor: mixTransparent(
                    typographyColorVar("primary"),
                    12
                  )
                }}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </Stack>
  );
};
