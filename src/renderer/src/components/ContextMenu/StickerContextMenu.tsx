import { ContextMenu } from "@components/ContextMenu";
import { ContextItem } from "@components/ContextItem";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { Divider, Stack, Typography } from "@mutualzz/ui-web";
import styled from "@emotion/styled";
import { StarIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  id: string;
  name: string;
  url: string;
  animated: boolean;
}

const PreviewImg = styled("img")({
  width: 48,
  height: 48,
  objectFit: "contain",
  borderRadius: 4
});

export const StickerContextMenu = observer(
  ({ id, name, url, animated }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const isFavorited = app.settings?.isFavoriteSticker(id) ?? false;

    return (
      <ContextMenu
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        id={`sticker-${id}`}
      >
        <Stack
          direction="row"
          alignItems="center"
          gap={8}
          padding="6px 8px 4px"
        >
          <PreviewImg src={url} alt={name} draggable={false} />
          <Stack direction="column" gap={2}>
            <Typography level="label-sm" weight="bold">
              {name}
            </Typography>
            <Typography level="label-xs" textColor="muted">
              {animated ? t("stickers.animated") : t("stickers.sticker")} · {id}
            </Typography>
          </Stack>
        </Stack>
        <Divider css={{ opacity: 0.5 }} />
        <ContextItem
          onClick={() => {
            app.settings?.toggleFavoriteSticker(id);
          }}
          endDecorator={
            <StarIcon size={14} weight={isFavorited ? "fill" : undefined} />
          }
          color={isFavorited ? "warning" : undefined}
        >
          {isFavorited ? t("favorites.remove") : t("favorites.add")}
        </ContextItem>
      </ContextMenu>
    );
  }
);
