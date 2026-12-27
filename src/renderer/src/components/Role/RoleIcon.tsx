import { twemojiFileName } from "@mutualzz/client";
import { Tooltip } from "@components/Tooltip";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { useAppStore } from "@hooks/useStores";
import type { Role } from "@stores/objects/Role";
import { getEmoji } from "@utils/emojis/emojis";
import { TWEMOJI_URL } from "@utils/urls";
import { observer } from "mobx-react-lite";

interface Props {
  role: Role | null | undefined;
  size?: number | string;
  respectSetting?: boolean;
  withTooltip?: boolean;
}

export const roleIconSource = (role: Role) => {
  if (role.iconUrl) return role.iconUrl;
  if (!role.unicodeEmoji) return null;

  const emojiData = getEmoji(role.unicodeEmoji);
  if (!emojiData) return null;

  return `${TWEMOJI_URL}/${twemojiFileName(emojiData.hexcode)}.svg`;
};

export const RoleIcon = observer(
  ({
    role,
    size = "1.25em",
    respectSetting = true,
    withTooltip = true
  }: Props) => {
    const app = useAppStore();

    if (!role?.hasIcon) return null;
    if (respectSetting && app.settings?.showRoleIcons === false) return null;

    const source = roleIconSource(role);
    if (!source) return null;

    const roleName = markdownToPlainText(role.name);

    const image = (
      <img
        src={source}
        alt={roleName}
        aria-label={roleName}
        draggable={false}
        css={{
          width: size,
          height: size,
          objectFit: "contain",
          display: "block",
          flexShrink: 0
        }}
      />
    );

    if (!withTooltip) return image;

    return (
      <Tooltip content={roleName} placement="top">
        {image}
      </Tooltip>
    );
  }
);
