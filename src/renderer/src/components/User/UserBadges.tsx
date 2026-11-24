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
import { useTranslation } from "react-i18next";

interface Props {
  flags: BitField<UserFlags>;
  settings?: BadgeSettings | null;
  size?: number;
}

export const UserBadges = observer(({ flags, settings, size = 20 }: Props) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const badges = getUserBadges(flags.toBigInt(), settings);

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
      {badges.map((badge) => (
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
    </Stack>
  );
});
