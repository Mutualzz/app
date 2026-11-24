import { AnimatedPaper } from "@components/Animated/AnimatedPaper";
import { AvatarDefaultColorControls } from "@components/Avatar/AvatarEditor/AvatarDefaultColorControls";
import { AvatarDefaultGrid } from "@components/Avatar/AvatarEditor/AvatarDefaultGrid";
import { AvatarPreviousGrid } from "@components/Avatar/AvatarEditor/AvatarPreviousGrid";
import { useDefaultAvatar } from "@components/Avatar/useDefaultAvatar";
import { usePreviousAvatar } from "@components/Avatar/usePreviousAvatar";
import { useModal } from "@contexts/Modal.context";
import {
  Button,
  ButtonGroup,
  Radio,
  RadioGroup,
  Stack
} from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

type AvatarsPage = "default" | "previous";

export const Avatars = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { closeAllModals, closeModal } = useModal();
  const defaults = useDefaultAvatar(closeAllModals);
  const previous = usePreviousAvatar(closeAllModals);

  const [currentPage, setCurrentPage] = useState<AvatarsPage>("default");

  const busy = defaults.saving || previous.saving || previous.deleting;
  const showSave =
    currentPage === "default"
      ? defaults.selectedType !== null
      : previous.selectedAvatar !== null;

  const changePage = (page: AvatarsPage) => {
    defaults.clearSelection();
    previous.clearSelection();
    setCurrentPage(page);
  };

  const save = () => {
    if (currentPage === "default") defaults.save();
    else previous.save();
  };

  return (
    <AnimatedPaper
      elevation={4}
      borderRadius={40}
      minWidth={{ xs: "90vw", sm: 340, md: 420, lg: 500 }}
      maxWidth={600}
      direction="column"
      minHeight={300}
      justifyContent="center"
      alignItems="center"
      initial={{ scale: 0.95 }}
      animate={{ scale: 1 }}
      height="35rem"
    >
      <Stack
        width="100%"
        height="100%"
        position="relative"
        direction="column"
        px="5rem"
        py={{ xs: "1rem", sm: "4rem", md: "4.5rem" }}
        alignItems="center"
        justifyContent="center"
        minHeight={0}
        overflow="auto"
      >
        {currentPage === "default" && (
          <Stack
            direction="column"
            spacing={1.25}
            alignItems="center"
            justifyContent="center"
          >
            <AvatarDefaultGrid defaults={defaults} />
            <AvatarDefaultColorControls defaults={defaults} />
          </Stack>
        )}
        {currentPage === "previous" && (
          <AvatarPreviousGrid previous={previous} />
        )}
      </Stack>
      <Stack
        spacing="1rem"
        pb={{ xs: "1rem", sm: "2rem" }}
        px={{ xs: "1rem", sm: "2rem", md: "4rem" }}
        justifyContent="space-between"
        alignItems="center"
        width="100%"
        flexShrink={0}
      >
        <Stack spacing={1.75} alignItems="center" justifyContent="center">
          <RadioGroup
            orientation="horizontal"
            onChange={(_event, value) => changePage(value as AvatarsPage)}
            disabled={busy}
            value={currentPage}
          >
            <Radio
              label={t("profile.avatar.presets.default")}
              value="default"
            />
            <Radio
              label={t("profile.avatar.presets.previous")}
              value="previous"
            />
          </RadioGroup>
        </Stack>

        <ButtonGroup orientation="horizontal" spacing={2.5}>
          {showSave && (
            <Button disabled={busy} onClick={save} color="success">
              {tCommon("save")}
            </Button>
          )}
          <Button color="danger" onClick={() => closeModal()}>
            {tCommon("cancel")}
          </Button>
        </ButtonGroup>
      </Stack>
    </AnimatedPaper>
  );
});
