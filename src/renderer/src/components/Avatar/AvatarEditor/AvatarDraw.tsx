import { AnimatedPaper } from "@components/Animated/AnimatedPaper";
import { AvatarDrawCanvas } from "@components/Avatar/AvatarEditor/AvatarDrawCanvas";
import { AvatarDrawControls } from "@components/Avatar/AvatarEditor/AvatarDrawControls";
import { AvatarDrawDraftPicker } from "@components/Avatar/AvatarEditor/AvatarDrawDraftPicker";
import { useAvatarDraw } from "@components/Avatar/useAvatarDraw";
import { useModal } from "@contexts/Modal.context";
import { Button, ButtonGroup, Stack, useTheme } from "@mutualzz/ui-web";
import { useMediaQuery } from "@react-hookz/web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AvatarDraw = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { theme } = useTheme();
  const { closeModal, closeAllModals } = useModal();
  const draw = useAvatarDraw(closeAllModals);

  const isMobile = useMediaQuery(
    theme.breakpoints.down("md").replace("@media", "")
  );
  const orientation = isMobile ? "horizontal" : "vertical";
  const buttonSize = isMobile ? "sm" : "md";

  const onCancel = () => {
    draw.reset();
    closeModal();
  };

  return (
    <AnimatedPaper
      direction={isMobile ? "column" : "row"}
      justifyContent="space-between"
      alignItems="center"
      spacing={5}
      elevation={3}
      width="60vw"
      position="relative"
      p={{ xs: "0.5rem", sm: "1rem", md: "2rem" }}
      borderRadius={{ xs: "1rem", sm: "1.5rem" }}
      overflow="hidden"
      initial={{ scale: 0.95 }}
      animate={{ scale: 1 }}
    >
      <Stack
        direction="column"
        spacing={2.5}
        justifyContent="center"
        alignItems="center"
        minWidth={isMobile ? 200 : 250}
        position={isMobile ? "static" : "absolute"}
        left={isMobile ? undefined : 5}
        top={isMobile ? undefined : 5}
      >
        <AvatarDrawDraftPicker draw={draw} compact={isMobile} />
      </Stack>
      <Stack
        direction="column"
        alignItems="center"
        justifyContent="center"
        width={isMobile ? "100%" : undefined}
      >
        <AvatarDrawControls draw={draw} compact={isMobile} />
      </Stack>
      <Stack position="relative" spacing={2.5} direction="column">
        <AvatarDrawCanvas
          draw={draw}
          canvasSize={isMobile ? "256px" : "512px"}
        />
      </Stack>
      <ButtonGroup
        spacing={orientation === "horizontal" ? 1 : 10}
        orientation={orientation}
        size={buttonSize}
      >
        <Button
          onClick={draw.clear}
          color="danger"
          disabled={draw.emptyCanvas || draw.saving}
        >
          {t("profile.avatar.draw.clear")}
        </Button>
        <ButtonGroup
          disabled={draw.saving}
          color="warning"
          orientation={orientation}
          size={buttonSize}
        >
          <Button onClick={draw.undo}>{t("profile.avatar.draw.undo")}</Button>
          <Button onClick={draw.redo}>{t("profile.avatar.draw.redo")}</Button>
        </ButtonGroup>
        <Button
          disabled={draw.emptyCanvas || draw.saving}
          color="success"
          onClick={draw.save}
        >
          {tCommon("save")}
        </Button>
        <Button
          disabled={draw.emptyCanvas || draw.saving}
          color="success"
          onClick={draw.saveDraft}
        >
          {t("profile.avatar.draw.saveDraft")}
        </Button>
        <Button color="danger" onClick={onCancel}>
          {tCommon("cancel")}
        </Button>
      </ButtonGroup>
    </AnimatedPaper>
  );
});
