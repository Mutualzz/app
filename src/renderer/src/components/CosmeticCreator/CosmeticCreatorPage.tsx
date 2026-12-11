import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { ProfileLeaveConfirm } from "@components/Profile/editor/ProfileLeaveConfirm";
import {
  isEditableInputFocused,
  isProfileRedoKey,
  isProfileUndoKey
} from "@components/Profile/editor/utils/profileEditor.utils";
import { ProfileLayout } from "@components/Profile/viewer/ProfileLayout";
import { ThemeCreatorSidePanel } from "@components/ThemeCreator/ThemeCreatorSidePanel";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import { Box, ButtonGroup, Stack } from "@mutualzz/ui-web";
import {
  CREATOR_COSMETIC_KINDS,
  type CreatorCosmeticKind
} from "@stores/CosmeticCreator.store";
import { ArrowUUpLeftIcon, ArrowUUpRightIcon } from "@phosphor-icons/react";
import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { navigateToResumeRoute } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { CosmeticCreatorPreview } from "./CosmeticCreatorPreview";
import { CosmeticCreatorRail } from "./CosmeticCreatorRail";
import { CosmeticCreatorDetails } from "./pages/CosmeticCreatorDetails";
import { CosmeticCreatorLayers } from "./pages/CosmeticCreatorLayers";
import { CosmeticCreatorLibrary } from "./pages/CosmeticCreatorLibrary";
import { CosmeticCreatorNew } from "./pages/CosmeticCreatorNew";
import { CosmeticCreatorYours } from "./pages/CosmeticCreatorYours";
import { useCosmeticActions, useMyCosmetics } from "./useCosmetics";

const toFieldErrors = (error: HttpException) => {
  const fieldErrors: Record<string, string> = {};
  error.errors?.forEach((fieldError) => {
    fieldErrors[fieldError.path] = fieldError.message;
  });
  return fieldErrors;
};

export const CosmeticCreatorPage = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const navigate = useNavigate();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const { openModal } = useModal();
  const creator = app.cosmeticCreator;
  const { values, currentPage, panelOpen, isDirty, canUndo, canRedo } = creator;
  const { data } = useMyCosmetics();
  const actions = useCosmeticActions();
  const [saving, setSaving] = useState(false);

  const loaded = values.id
    ? (data?.cosmetics.find((cosmetic) => cosmetic.id === values.id) ?? null)
    : null;
  const removed = loaded?.status === "removed";

  const leaveEditor = useCallback(() => {
    if (canGoBack) router.history.back();
    else navigateToResumeRoute(app, navigate);
  }, [canGoBack, router, app, navigate]);

  const handleBack = () => {
    if (creator.isDirty) {
      openModal(
        "cosmetic-creator-leave",
        <ProfileLeaveConfirm onConfirm={leaveEditor} />
      );
      return;
    }
    leaveEditor();
  };

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!creator.isDirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [creator]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableInputFocused()) return;

      if (isProfileUndoKey(event)) {
        event.preventDefault();
        creator.undo();
      } else if (isProfileRedoKey(event)) {
        event.preventDefault();
        creator.redo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [creator]);

  const switchKind = (kind: CreatorCosmeticKind) => {
    if (kind === values.kind) return;
    const action = () => creator.setKind(kind);
    if (!creator.isDirty) {
      action();
      return;
    }
    openModal(
      "cosmetic-creator-discard",
      <ProfileLeaveConfirm onConfirm={action} />
    );
  };

  const save = async () => {
    setSaving(true);
    try {
      const isNew = !values.id;
      const cosmetic = values.id
        ? await actions.update(values.id, values)
        : await actions.create(values);
      creator.markSaved(cosmetic);
      if (isNew)
        await actions
          .equip(cosmetic.kind, cosmetic.id, creator.spaceId)
          .catch(() => toast.error(t("cosmeticCreator.actionFailed")));
    } catch (error) {
      const fieldErrors = toFieldErrors(error as HttpException);
      creator.setErrors(fieldErrors);
      if (!Object.keys(fieldErrors).length)
        toast.error(t("cosmeticCreator.actionFailed"));
    } finally {
      setSaving(false);
    }
  };

  const titleBarActions = (
    <Stack direction="row" spacing={1} alignItems="center">
      <ButtonGroup
        toggleable
        exclusive
        size="sm"
        color="neutral"
        value={values.kind}
        onChange={(kind: CreatorCosmeticKind | null) => {
          if (kind) switchKind(kind);
        }}
      >
        {CREATOR_COSMETIC_KINDS.map((kind) => (
          <Button key={kind} value={kind}>
            {t(`cosmeticCreator.kinds.${kind}`)}
          </Button>
        ))}
      </ButtonGroup>
      <Tooltip content={tCommon("undo")}>
        <IconButton
          size="sm"
          variant="plain"
          disabled={!canUndo}
          onClick={creator.undo}
          aria-label={tCommon("undo")}
        >
          <ArrowUUpLeftIcon />
        </IconButton>
      </Tooltip>
      <Tooltip content={tCommon("redo")}>
        <IconButton
          size="sm"
          variant="plain"
          disabled={!canRedo}
          onClick={creator.redo}
          aria-label={tCommon("redo")}
        >
          <ArrowUUpRightIcon />
        </IconButton>
      </Tooltip>
      <Button
        size="sm"
        color="neutral"
        disabled={!isDirty}
        onClick={creator.resetToBaseline}
      >
        {t("cosmeticCreator.actions.reset")}
      </Button>
      <Button
        size="sm"
        color="primary"
        loading={saving}
        disabled={creator.nameEmpty || !isDirty || removed}
        onClick={save}
      >
        {values.id
          ? t("cosmeticCreator.actions.save")
          : t("cosmeticCreator.actions.create")}
      </Button>
    </Stack>
  );

  return (
    <ProfileLayout
      title={t("cosmeticCreator.title")}
      actions={titleBarActions}
      backLabel={t("cosmeticCreator.close")}
      backDanger
      onBack={handleBack}
    >
      <Stack
        direction="row"
        spacing={1}
        p={1}
        width="100%"
        height="100%"
        minHeight={0}
        minWidth={0}
      >
        <CosmeticCreatorRail />

        {panelOpen && (
          <ThemeCreatorSidePanel
            title={t(`cosmeticCreator.pages.${currentPage}`)}
            onClose={creator.closePanel}
          >
            {currentPage === "yours" && <CosmeticCreatorYours />}
            {currentPage === "new" && <CosmeticCreatorNew />}
            {currentPage === "library" && <CosmeticCreatorLibrary />}
            {currentPage === "details" && <CosmeticCreatorDetails />}
            {currentPage === "layers" && <CosmeticCreatorLayers />}
          </ThemeCreatorSidePanel>
        )}

        <Box flex={1} minWidth={0} minHeight={0} p={2}>
          <CosmeticCreatorPreview />
        </Box>
      </Stack>
    </ProfileLayout>
  );
});
