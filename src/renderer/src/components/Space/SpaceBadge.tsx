import { Tooltip } from "@components/Tooltip";
import { getSpaceBadge, type SpaceBadgeFlag } from "@mutualzz/bitfield";
import { useTheme } from "@mutualzz/ui-web";
import {
  CheckCircleIcon,
  HandshakeIcon,
  type Icon,
  SealCheckIcon
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  flags: bigint | string;
  size?: number;
}

const badgeIcons: Record<SpaceBadgeFlag, Icon> = {
  Official: SealCheckIcon,
  Partnered: HandshakeIcon,
  Verified: CheckCircleIcon
};

export const SpaceBadge = ({ flags, size = 16 }: Props) => {
  const { t } = useTranslation("space");
  const { theme } = useTheme();
  const badge = getSpaceBadge(flags);

  if (!badge) return null;

  const BadgeIcon = badgeIcons[badge];
  const label = t(`badges.${badge}`);

  return (
    <Tooltip content={label} placement="bottom">
      <span
        role="img"
        aria-label={label}
        css={{
          display: "inline-flex",
          alignItems: "center",
          lineHeight: 0,
          flexShrink: 0,
          color: theme.typography.colors.primary
        }}
      >
        <BadgeIcon size={size} weight="fill" />
      </span>
    </Tooltip>
  );
};
