import { Tooltip } from "@components/Tooltip";
import {
  type BadgeSettings,
  type BitField,
  getUserBadges,
  type UserFlags
} from "@mutualzz/bitfield";
import { dynamicElevation, formatColor } from "@mutualzz/ui-core";
import { Stack, useTheme } from "@mutualzz/ui-web";
import { REST } from "@stores/REST.store";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { PiCaretLeftBold } from "react-icons/pi";
import { useTranslation } from "react-i18next";

interface Props {
  flags: BitField<UserFlags>;
  settings?: BadgeSettings | null;
  size?: number;
  max?: number;
}

export const UserBadges = observer(
  ({ flags, settings, size = 20, max = 6 }: Props) => {
    const { t } = useTranslation("common");
    const { theme } = useTheme();
    const [expanded, setExpanded] = useState(false);
    const badges = getUserBadges(flags.toBigInt(), settings);
    const overflowing = badges.length > max;
    const visibleBadges =
      overflowing && !expanded ? badges.slice(0, max - 1) : badges;
    const hiddenBadges = overflowing ? badges.slice(max - 1) : [];
    const chipBackground = formatColor(theme.colors.neutral, {
      format: "hexa",
      alpha: 15
    });
    const chipHoverBackground = formatColor(theme.colors.neutral, {
      format: "hexa",
      alpha: 25
    });

    if (badges.length === 0) return null;

    return (
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.5}
        flexWrap="wrap"
        role="list"
        aria-label={t("badges.label")}
        p="4px 6px"
        mt="4px"
        alignSelf="flex-start"
        width="fit-content"
        maxWidth="100%"
        borderRadius={999}
        border={`1px solid ${formatColor(theme.colors.neutral, {
          format: "hexa",
          alpha: 15
        })}`}
        css={{
          background: formatColor(dynamicElevation(theme.colors.surface, 5), {
            alpha: 60,
            format: "hexa"
          })
        }}
      >
        {visibleBadges.map((badge) => (
          <Tooltip key={badge} content={t(`badges.${badge}`)}>
            <img
              role="listitem"
              src={REST.makeCDNUrl(`/badges/${badge}`)}
              alt={t(`badges.${badge}`)}
              width={size}
              height={size}
              draggable={false}
              css={{
                display: "block",
                filter: "drop-shadow(0 1px 1px rgba(0, 0, 0, 0.3))",
                transition: "transform 0.15s ease, filter 0.15s ease",
                ":hover": {
                  transform: "translateY(-1px) scale(1.1)",
                  filter: "drop-shadow(0 2px 2px rgba(0, 0, 0, 0.35))"
                },
                "@media (prefers-reduced-motion: reduce)": {
                  transition: "none",
                  ":hover": { transform: "none" }
                }
              }}
            />
          </Tooltip>
        ))}
        {overflowing && (
          <span role="listitem" css={{ display: "inline-flex" }}>
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={
                expanded
                  ? t("badges.showLess")
                  : t("badges.more", { count: hiddenBadges.length })
              }
              onClick={(event) => {
                event.stopPropagation();
                setExpanded((current) => !current);
              }}
              css={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                height: size,
                minWidth: size,
                padding: "0 4px",
                margin: 0,
                border: "none",
                borderRadius: 999,
                fontFamily: "inherit",
                fontSize: Math.round(size * 0.55),
                fontWeight: 600,
                lineHeight: 1,
                color: theme.typography.colors.muted,
                background: chipBackground,
                cursor: "pointer",
                userSelect: "none",
                transition: "background 0.2s ease, color 0.2s ease",
                ":hover": {
                  background: chipHoverBackground,
                  color: theme.typography.colors.primary
                },
                ":focus-visible": {
                  outline: `2px solid ${theme.colors.primary}`,
                  outlineOffset: 1
                }
              }}
            >
              {expanded ? (
                <PiCaretLeftBold size={Math.round(size * 0.55)} />
              ) : (
                `+${hiddenBadges.length}`
              )}
            </button>
          </span>
        )}
      </Stack>
    );
  }
);
