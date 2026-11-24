import { AvatarDrawCanvas } from "@components/Avatar/AvatarEditor/AvatarDrawCanvas";
import { AvatarDrawDraftPicker } from "@components/Avatar/AvatarEditor/AvatarDrawDraftPicker";
import {
  AvatarEditorWorkspace,
  AvatarToolbarDivider
} from "@components/Avatar/AvatarEditor/AvatarEditorWorkspace";
import {
  type AvatarDrawState,
  useAvatarDraw
} from "@components/Avatar/useAvatarDraw";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { InputColor, InputNumber, Stack } from "@mutualzz/ui-web";
import {
  ArrowUUpLeftIcon,
  ArrowUUpRightIcon,
  EraserIcon,
  PaintBrushIcon,
  TrashIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const STUDIO_CANVAS_PX = 360;

interface DrawProps {
  draw: AvatarDrawState;
}

const AvatarDrawToolbar = observer(({ draw }: DrawProps) => {
  const { t } = useTranslation("settings");
  const sizeLabel = draw.eraserMode
    ? t("profile.avatar.draw.eraserSize")
    : t("profile.avatar.draw.brushSize");

  return (
    <>
      <Tooltip content={t("profile.avatar.draw.undo")}>
        <IconButton
          size="sm"
          variant="plain"
          disabled={draw.saving}
          onClick={draw.undo}
          aria-label={t("profile.avatar.draw.undo")}
        >
          <ArrowUUpLeftIcon />
        </IconButton>
      </Tooltip>
      <Tooltip content={t("profile.avatar.draw.redo")}>
        <IconButton
          size="sm"
          variant="plain"
          disabled={draw.saving}
          onClick={draw.redo}
          aria-label={t("profile.avatar.draw.redo")}
        >
          <ArrowUUpRightIcon />
        </IconButton>
      </Tooltip>
      <Tooltip content={t("profile.avatar.draw.clear")}>
        <IconButton
          size="sm"
          variant="plain"
          color="danger"
          disabled={draw.emptyCanvas || draw.saving}
          onClick={draw.clear}
          aria-label={t("profile.avatar.draw.clear")}
        >
          <TrashIcon />
        </IconButton>
      </Tooltip>

      <AvatarToolbarDivider />

      <Tooltip content={t("profile.avatar.draw.brush")}>
        <IconButton
          size="sm"
          variant={draw.eraserMode ? "plain" : "soft"}
          color={draw.eraserMode ? undefined : "primary"}
          aria-pressed={!draw.eraserMode}
          disabled={draw.saving}
          onClick={() => draw.setEraserMode(false)}
          aria-label={t("profile.avatar.draw.brush")}
        >
          <PaintBrushIcon weight={draw.eraserMode ? "regular" : "fill"} />
        </IconButton>
      </Tooltip>
      <Tooltip content={t("profile.avatar.draw.eraser")}>
        <IconButton
          size="sm"
          variant={draw.eraserMode ? "soft" : "plain"}
          color={draw.eraserMode ? "primary" : undefined}
          aria-pressed={draw.eraserMode}
          disabled={draw.saving}
          onClick={() => draw.setEraserMode(true)}
          aria-label={t("profile.avatar.draw.eraser")}
        >
          <EraserIcon weight={draw.eraserMode ? "fill" : "regular"} />
        </IconButton>
      </Tooltip>
      <Tooltip content={sizeLabel}>
        <InputNumber
          size="sm"
          disabled={draw.saving}
          value={String(draw.size)}
          onChange={(event) => draw.setSize(event.target.valueAsNumber)}
          aria-label={sizeLabel}
          css={{ width: 76 }}
        />
      </Tooltip>

      <AvatarToolbarDivider />

      {!draw.eraserMode && (
        <Tooltip content={t("profile.avatar.draw.brushColor")}>
          <InputColor
            size="sm"
            disabled={draw.saving}
            value={draw.brushColor}
            onChange={(color) => draw.setBrushColor(color)}
            aria-label={t("profile.avatar.draw.brushColor")}
            showRandom
            css={{ width: 160 }}
          />
        </Tooltip>
      )}
      <Tooltip content={t("profile.avatar.draw.backgroundColor")}>
        <InputColor
          size="sm"
          disabled={draw.saving}
          value={draw.backgroundColor}
          onChange={(color) => draw.setBackgroundColor(color)}
          aria-label={t("profile.avatar.draw.backgroundColor")}
          allowAlpha
          showRandom
          css={{ width: 160 }}
        />
      </Tooltip>

      <AvatarToolbarDivider />

      <AvatarDrawDraftPicker draw={draw} inline />
    </>
  );
});

const AvatarDrawActions = observer(({ draw }: DrawProps) => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");

  return (
    <>
      <Button
        size="sm"
        color="neutral"
        variant="solid"
        disabled={draw.emptyCanvas || draw.saving}
        onClick={draw.saveDraft}
      >
        {t("profile.avatar.draw.saveDraft")}
      </Button>
      <Button
        size="sm"
        color="success"
        loading={draw.saving}
        disabled={draw.emptyCanvas}
        onClick={draw.save}
      >
        {tCommon("save")}
      </Button>
    </>
  );
});

export const AvatarDrawStudio = observer(() => {
  const { t } = useTranslation("settings");
  const draw = useAvatarDraw();

  return (
    <AvatarEditorWorkspace
      title={t("profile.methodDraw")}
      toolbar={<AvatarDrawToolbar draw={draw} />}
      actions={<AvatarDrawActions draw={draw} />}
    >
      <Stack
        width="100%"
        height="100%"
        alignItems="center"
        justifyContent="center"
        p={2}
        overflow="auto"
      >
        <AvatarDrawCanvas draw={draw} canvasSize={STUDIO_CANVAS_PX} />
      </Stack>
    </AvatarEditorWorkspace>
  );
});
