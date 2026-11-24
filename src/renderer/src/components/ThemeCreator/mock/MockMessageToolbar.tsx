import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { styled } from "@mutualzz/ui-core";
import { Divider, Stack, useTheme } from "@mutualzz/ui-web";
import {
  ArrowBendUpLeftIcon,
  PencilSimpleIcon,
  SmileyIcon,
  TrashIcon
} from "@phosphor-icons/react";
import { useRecentEmojis } from "@renderer/hooks/useRecentEmojis";
import { getSpriteStyle } from "@utils/emojis/emojiSprite";
import { getQuickReactionItems } from "@utils/quickReactionEmojis";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const EMOJI_SIZE = 20;

const QuickEmojiButton = styled("button")(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 28,
  height: 28,
  padding: 0,
  border: "none",
  borderRadius: 6,
  background: "transparent",
  cursor: "pointer",
  flexShrink: 0,
  transition: "background 120ms ease",

  "&:hover": {
    background: theme.colors.surface
  }
}));

const CustomEmojiImg = styled("img")({
  width: EMOJI_SIZE,
  height: EMOJI_SIZE,
  objectFit: "contain",
  borderRadius: 4
});

interface Props {
  isMine: boolean;
  header: boolean;
}

export const MockMessageToolbar = observer(({ isMine, header }: Props) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const { theme } = useTheme();
  const { recents } = useRecentEmojis();
  const quickItems = getQuickReactionItems(app, recents, 3);

  return (
    <Paper
      p={2}
      borderRadius={10}
      surfaceRole={theme.backgroundImageUrl ? "popout" : "toolbar"}
      elevation={app.settings?.preferEmbossed ? 5 : 2}
      position="absolute"
      right={20}
      zIndex={1}
      css={{ bottom: `calc(100% - ${header ? 4 : 24}px)` }}
    >
      <Stack direction="row" alignItems="center" spacing={1.25}>
        <Stack direction="row" alignItems="center" spacing={0.75}>
          {quickItems.map((item) => (
            <Tooltip key={item.key} offset={16} content={`:${item.title}:`}>
              <QuickEmojiButton
                type="button"
                aria-label={t("actions.reactWith", { emoji: item.title })}
              >
                {item.kind === "standard" ? (
                  <span
                    style={getSpriteStyle(item.sheetX, item.sheetY, EMOJI_SIZE)}
                    aria-label={item.title}
                  />
                ) : (
                  <CustomEmojiImg
                    src={item.expression.url}
                    alt={item.title}
                    draggable={false}
                  />
                )}
              </QuickEmojiButton>
            </Tooltip>
          ))}
          {quickItems.length > 0 && (
            <Divider orientation="vertical" css={{ opacity: 0.5 }} />
          )}
          <Tooltip offset={16} content={t("actions.addReaction")}>
            <IconButton
              variant="plain"
              size="sm"
              aria-label={t("actions.addReaction")}
            >
              <SmileyIcon weight="fill" />
            </IconButton>
          </Tooltip>
        </Stack>

        {isMine ? (
          <>
            <Tooltip offset={16} content={t("actions.edit")}>
              <IconButton variant="plain" size="sm">
                <PencilSimpleIcon weight="fill" />
              </IconButton>
            </Tooltip>
            <Tooltip offset={16} content={t("actions.delete")}>
              <IconButton color="danger" variant="plain" size="sm">
                <TrashIcon weight="fill" />
              </IconButton>
            </Tooltip>
          </>
        ) : (
          <Tooltip offset={16} content={t("actions.reply")}>
            <IconButton variant="plain" size="sm">
              <ArrowBendUpLeftIcon weight="fill" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Paper>
  );
});
