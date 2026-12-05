import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import {
  isEditableInputFocused,
  isProfileRedoKey,
  isProfileUndoKey
} from "@components/Profile/editor/utils/profileEditor.utils";
import { ProfileLeaveConfirm } from "@components/Profile/editor/ProfileLeaveConfirm";
import { ProfileLayout } from "@components/Profile/viewer/ProfileLayout";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { extractPrimaryFontFamily } from "@mutualzz/ui-core";
import { Box, Stack } from "@mutualzz/ui-web";
import { ArrowUUpLeftIcon, ArrowUUpRightIcon } from "@phosphor-icons/react";
import { useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { ensureAppFont } from "@utils/fonts/appFontLoader";
import { navigateToResumeRoute } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ThemeCreatorLibraryActions } from "./ThemeCreatorLibraryActions";
import { ThemeCreatorRail } from "./ThemeCreatorRail";
import { ThemeCreatorSidePanel } from "./ThemeCreatorSidePanel";
import { useThemeCreatorActions } from "./useThemeCreatorActions";
import { ThemeCreatorColorsAdaptive } from "./pages/colors/ThemeCreatorColorsAdaptive";
import { ThemeCreatorColorsBase } from "./pages/colors/ThemeCreatorColorsBase";
import { ThemeCreatorColorsFeedback } from "./pages/colors/ThemeCreatorColorsFeedback";
import { ThemeCreatorColorsTypography } from "./pages/colors/ThemeCreatorColorsTypography";
import { ThemeCreatorWallpaper } from "./pages/colors/ThemeCreatorWallpaper";
import { ThemeCreatorDetails } from "./pages/general/ThemeCreatorDetails";
import { ThemeCreatorLibrary } from "./pages/general/ThemeCreatorLibrary";
import { ThemeCreatorPreview } from "./preview/ThemeCreatorPreview";

export const ThemeCreatorPage = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const navigate = useNavigate();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const { openModal } = useModal();
  const creator = app.themeCreator;
  const {
    currentPage,
    values,
    panelOpen,
    closePanel,
    isDirty,
    nameEmpty,
    canUndo,
    canRedo,
    undo,
    redo
  } = creator;
  const accountId = app.account?.id;
  const viewingLibraryTheme = creator.loadedType === "library";
  const { ownedByUser, draftExists, isSaving, saveDraft, publish, update } =
    useThemeCreatorActions();

  const leaveEditor = useCallback(() => {
    if (canGoBack) router.history.back();
    else navigateToResumeRoute(app, navigate);
  }, [canGoBack, router, app, navigate]);

  const handleBack = () => {
    if (creator.isDirty) {
      openModal(
        "theme-creator-leave",
        <ProfileLeaveConfirm onConfirm={leaveEditor} />
      );
      return;
    }
    leaveEditor();
  };

  useEffect(() => {
    creator.openStartPage();
  }, [creator]);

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
        undo();
      } else if (isProfileRedoKey(event)) {
        event.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  useEffect(() => {
    const fontFamily =
      extractPrimaryFontFamily(values.typography.fontFamily) ??
      values.typography.fontFamily;

    void ensureAppFont(fontFamily, values.authorId ?? accountId).catch(() => {
      return;
    });
  }, [values.typography.fontFamily, values.authorId, accountId]);

  const titleBarActions = (
    <Stack direction="row" spacing={1}>
      <Tooltip content={tCommon("undo")}>
        <IconButton
          size="sm"
          variant="plain"
          disabled={!canUndo}
          onClick={undo}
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
          onClick={redo}
          aria-label={tCommon("redo")}
        >
          <ArrowUUpRightIcon />
        </IconButton>
      </Tooltip>
      <Button
        size="sm"
        color="neutral"
        disabled={!isDirty}
        onClick={creator.resetToBaseTheme}
      >
        {t("themeCreator.actions.reset")}
      </Button>
      <ThemeCreatorLibraryActions ownedByUser={ownedByUser} />
      {!ownedByUser && !viewingLibraryTheme && (
        <Button
          size="sm"
          color="warning"
          disabled={nameEmpty || !isDirty}
          onClick={saveDraft}
        >
          {draftExists
            ? t("themeCreator.actions.updateDraft")
            : t("themeCreator.actions.saveDraft")}
        </Button>
      )}
      {!viewingLibraryTheme && (
        <Button
          size="sm"
          color="primary"
          loading={isSaving}
          disabled={nameEmpty || (ownedByUser && !isDirty)}
          onClick={ownedByUser ? update : publish}
        >
          {ownedByUser
            ? t("themeCreator.actions.update")
            : t("themeCreator.actions.publish")}
        </Button>
      )}
    </Stack>
  );

  return (
    <ProfileLayout
      title={t("themeCreator.title")}
      actions={titleBarActions}
      backLabel={t("themeCreator.close")}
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
        <ThemeCreatorRail />

        {panelOpen && (
          <ThemeCreatorSidePanel
            title={t(`themeCreator.pages.${currentPage}`)}
            onClose={closePanel}
          >
            {currentPage === "library" && <ThemeCreatorLibrary />}
            {currentPage === "details" && <ThemeCreatorDetails />}
            {!values.adaptive && (
              <>
                {currentPage === "base" && <ThemeCreatorColorsBase />}
                {currentPage === "feedback" && <ThemeCreatorColorsFeedback />}
                {currentPage === "typography" && (
                  <ThemeCreatorColorsTypography />
                )}
              </>
            )}
            {values.adaptive && currentPage === "adaptive" && (
              <ThemeCreatorColorsAdaptive />
            )}
            {currentPage === "wallpaper" && <ThemeCreatorWallpaper />}
          </ThemeCreatorSidePanel>
        )}

        <Box flex={1} minWidth={0} minHeight={0} p={2}>
          <ThemeCreatorPreview />
        </Box>
      </Stack>
    </ProfileLayout>
  );
});
