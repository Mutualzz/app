import type { AvatarDrawState } from "@components/Avatar/useAvatarDraw";
import {
  Button,
  InputColor,
  InputNumber,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import { EraserIcon, PaintBrushIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  draw: AvatarDrawState;
  compact?: boolean;
}

export const AvatarDrawControls = observer(
  ({ draw, compact = false }: Props) => {
    const { t } = useTranslation("settings");
    const controlSize = compact ? "sm" : "md";

    return (
      <Stack direction="column" spacing={1.25} width="100%">
        <Button
          fullWidth
          startDecorator={
            draw.eraserMode ? (
              <EraserIcon weight="fill" />
            ) : (
              <PaintBrushIcon weight="fill" />
            )
          }
          onClick={draw.toggleEraser}
          color="neutral"
          disabled={draw.saving}
          size={controlSize}
        >
          {draw.eraserMode
            ? t("profile.avatar.draw.eraser")
            : t("profile.avatar.draw.brush")}
        </Button>
        <Stack direction="column" spacing={0.5}>
          <Typography level="body-xs">
            {draw.eraserMode
              ? t("profile.avatar.draw.eraserSize")
              : t("profile.avatar.draw.brushSize")}
          </Typography>
          <InputNumber
            disabled={draw.saving}
            onChange={(event) => draw.setSize(event.target.valueAsNumber)}
            fullWidth
            value={String(draw.size)}
            size={controlSize}
          />
        </Stack>
        {!draw.eraserMode && (
          <Stack direction="column" spacing={0.5}>
            <Typography level="body-xs">
              {t("profile.avatar.draw.brushColor")}
            </Typography>
            <InputColor
              disabled={draw.saving}
              size={controlSize}
              value={draw.brushColor}
              fullWidth
              onChange={(color) => draw.setBrushColor(color)}
              showRandom
            />
          </Stack>
        )}
        <Stack direction="column" spacing={0.5}>
          <Typography level="body-xs">
            {t("profile.avatar.draw.backgroundColor")}
          </Typography>
          <InputColor
            disabled={draw.saving}
            size={controlSize}
            value={draw.backgroundColor}
            fullWidth
            onChange={(color) => draw.setBackgroundColor(color)}
            allowAlpha
            showRandom
          />
        </Stack>
      </Stack>
    );
  }
);
