import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { CaretDownIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

const faqKeys = ["report", "appeal", "delete", "block"] as const;

export const SupportFaq = () => {
  const { t } = useTranslation("common");

  return (
    <Stack direction="column" css={{ gap: 8 }}>
      {faqKeys.map((key) => (
        <details
          key={key}
          css={{
            borderRadius: 12,
            backgroundColor: mixTransparent(typographyColorVar("primary"), 6),
            "&[open] .faq-caret": { transform: "rotate(180deg)" }
          }}
        >
          <summary
            css={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "13px 16px",
              borderRadius: 12,
              cursor: "pointer",
              listStyle: "none",
              "&::-webkit-details-marker": { display: "none" },
              "&:hover": {
                backgroundColor: mixTransparent(
                  typographyColorVar("primary"),
                  6
                )
              },
              "&:focus-visible": {
                outline: `2px solid ${themeColorVar("primary")}`,
                outlineOffset: -2
              }
            }}
          >
            <Typography level="body-md" fontWeight={600} css={{ flex: 1 }}>
              {t(`support.faqItems.${key}.q`)}
            </Typography>
            <span
              className="faq-caret"
              css={{
                display: "flex",
                color: typographyColorVar("muted"),
                transition: "transform 0.15s ease"
              }}
            >
              <CaretDownIcon weight="bold" aria-hidden />
            </span>
          </summary>
          <div css={{ padding: "0 16px 14px" }}>
            <Typography level="body-sm" textColor="secondary">
              {t(`support.faqItems.${key}.a`)}
            </Typography>
          </div>
        </details>
      ))}
    </Stack>
  );
};
