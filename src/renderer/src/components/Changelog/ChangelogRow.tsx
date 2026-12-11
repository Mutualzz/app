import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import type { APIChangelog, ChangelogPlatform } from "@mutualzz/types";
import { Typography, useTheme } from "@mutualzz/ui-web";
import { SparkleIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import { ChangelogVersionPills } from "./ChangelogVersionPills";

interface ChangelogRowProps {
  changelog: APIChangelog;
  active?: boolean;
  newLabel?: string;
  platforms?: ChangelogPlatform[];
  onClick: () => void;
}

export const ChangelogRow = ({
  changelog,
  active = false,
  newLabel,
  platforms,
  onClick
}: ChangelogRowProps) => {
  const { theme } = useTheme();
  const tint = mixTransparent(themeColorVar("primary"), 16);

  return (
    <button
      type="button"
      aria-current={active ? "true" : undefined}
      onClick={onClick}
      css={{
        appearance: "none",
        border: "none",
        width: "100%",
        minWidth: 0,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        gap: theme.spacing(3),
        padding: theme.spacing(2.5),
        borderRadius: 12,
        textAlign: "left",
        fontFamily: "inherit",
        color: typographyColorVar("primary"),
        cursor: "pointer",
        backgroundColor: active ? tint : "transparent",
        transition: "background-color 0.12s ease",
        "&:hover": {
          backgroundColor: active
            ? tint
            : mixTransparent(typographyColorVar("primary"), 8)
        },
        "&:focus-visible": {
          outline: `2px solid ${themeColorVar("primary")}`,
          outlineOffset: -2
        }
      }}
    >
      {changelog.imageUrl ? (
        <img
          src={changelog.imageUrl}
          alt=""
          css={{
            flexShrink: 0,
            width: 56,
            height: 40,
            borderRadius: 10,
            objectFit: "cover"
          }}
        />
      ) : (
        <span
          aria-hidden
          css={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            width: 56,
            height: 40,
            borderRadius: 10,
            fontSize: 19,
            color: active ? themeColorVar("primary") : "inherit",
            backgroundColor: mixTransparent(
              active ? themeColorVar("primary") : typographyColorVar("primary"),
              active ? 22 : 8
            )
          }}
        >
          <SparkleIcon weight={active ? "fill" : "regular"} />
        </span>
      )}
      <span
        css={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          flex: 1,
          minWidth: 0,
          gap: theme.spacing(1.25)
        }}
      >
        <span
          css={{
            display: "flex",
            alignItems: "center",
            gap: theme.spacing(1.5),
            maxWidth: "100%"
          }}
        >
          <Typography
            level="body-sm"
            fontWeight={active ? 700 : 600}
            overflow="hidden"
            textOverflow="ellipsis"
            whiteSpace="nowrap"
          >
            {changelog.title}
          </Typography>
          {newLabel ? (
            <span
              css={{
                flexShrink: 0,
                padding: `1px ${theme.spacing(1.75)}`,
                borderRadius: 999,
                color: themeColorVar("primary"),
                backgroundColor: mixTransparent(themeColorVar("primary"), 16)
              }}
            >
              <Typography
                level="body-xs"
                fontWeight={700}
                whiteSpace="nowrap"
                css={{ color: "inherit" }}
              >
                {newLabel}
              </Typography>
            </span>
          ) : null}
        </span>
        <span
          css={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: theme.spacing(1.5)
          }}
        >
          <Typography level="body-xs" textColor="muted" whiteSpace="nowrap">
            {dayjs(changelog.publishedAt).format("MMM D, YYYY")}
          </Typography>
          <ChangelogVersionPills changelog={changelog} platforms={platforms} />
        </span>
      </span>
    </button>
  );
};
