import type { CSSObject } from "@emotion/react";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-web";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import type { SettingsPage } from "./Settings.types";

interface Props {
  page: SettingsPage;
  active: boolean;
  activeSubcategoryId?: string;
  onNavigate: (address: string) => void;
}

const UNFOLD_TRANSITION = "0.18s ease";

const navButtonStyles: CSSObject = {
  appearance: "none",
  border: "none",
  width: "100%",
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  textAlign: "left",
  fontFamily: "inherit",
  cursor: "pointer",
  backgroundColor: "transparent",
  transition: "background-color 0.12s ease, color 0.12s ease",
  "&:hover": {
    color: typographyColorVar("primary"),
    backgroundColor: mixTransparent(typographyColorVar("primary"), 8)
  },
  "&:focus-visible": {
    outline: `2px solid ${themeColorVar("primary")}`,
    outlineOffset: -2
  }
};

const labelStyles: CSSObject = {
  flex: 1,
  minWidth: 0,
  overflowWrap: "anywhere",
  lineHeight: 1.25
};

export const SettingsNavItem = ({
  page,
  active,
  activeSubcategoryId,
  onNavigate
}: Props) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const subcategoriesId = useId();
  const unfolds = page.subcategories.length > 1;

  return (
    <div>
      <button
        type="button"
        aria-current={active && !unfolds ? "page" : undefined}
        aria-expanded={unfolds ? active : undefined}
        aria-controls={unfolds ? subcategoriesId : undefined}
        onClick={() => onNavigate(page.id)}
        css={{
          ...navButtonStyles,
          gap: theme.spacing(2.5),
          padding: theme.spacing(1.25),
          borderRadius: 10,
          fontSize: 14,
          fontWeight: active ? 700 : 500,
          color: typographyColorVar(active ? "primary" : "secondary")
        }}
      >
        <span
          aria-hidden
          css={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            width: 30,
            height: 30,
            borderRadius: 9,
            fontSize: 17,
            color: active ? themeColorVar("primary") : "inherit",
            backgroundColor: active
              ? mixTransparent(themeColorVar("primary"), 22)
              : mixTransparent(typographyColorVar("primary"), 8),
            transition: "background-color 0.12s ease, color 0.12s ease"
          }}
        >
          {page.icon}
        </span>
        <span css={labelStyles}>{t(page.titleKey)}</span>
      </button>

      {unfolds && (
        <div
          id={subcategoriesId}
          css={{
            display: "grid",
            gridTemplateRows: active ? "1fr" : "0fr",
            visibility: active ? "visible" : "hidden",
            transition: `grid-template-rows ${UNFOLD_TRANSITION}, visibility ${UNFOLD_TRANSITION}`
          }}
        >
          <div css={{ minHeight: 0, overflow: "hidden" }}>
            <div
              css={{
                display: "flex",
                flexDirection: "column",
                margin: `${theme.spacing(1)} 0 ${theme.spacing(1)} calc(${theme.spacing(1.25)} + 14px)`,
                borderLeft: `1px solid ${mixTransparent(typographyColorVar("primary"), 18)}`
              }}
            >
              {page.subcategories.map((subcategory) => {
                const selected =
                  active && subcategory.id === activeSubcategoryId;

                return (
                  <button
                    key={subcategory.id}
                    type="button"
                    aria-current={selected ? "page" : undefined}
                    onClick={() => onNavigate(`${page.id}/${subcategory.id}`)}
                    css={{
                      ...navButtonStyles,
                      position: "relative",
                      padding: `${theme.spacing(1.5)} ${theme.spacing(2)} ${theme.spacing(1.5)} ${theme.spacing(4.5)}`,
                      borderRadius: "0 8px 8px 0",
                      fontSize: 13,
                      fontWeight: selected ? 600 : 500,
                      color: typographyColorVar(selected ? "primary" : "muted"),
                      "&::before": {
                        content: '""',
                        position: "absolute",
                        left: -1,
                        top: 4,
                        bottom: 4,
                        width: 3,
                        borderRadius: 3,
                        backgroundColor: themeColorVar("primary"),
                        opacity: selected ? 1 : 0,
                        transition: "opacity 0.12s ease"
                      }
                    }}
                  >
                    <span css={labelStyles}>{t(subcategory.titleKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
