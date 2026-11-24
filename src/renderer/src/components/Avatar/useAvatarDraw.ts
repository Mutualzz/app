import { useAppStore } from "@hooks/useStores";
import type { ColorLike } from "@mutualzz/ui-core";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import type { CanvasPath, ReactSketchCanvasRef } from "react-sketch-canvas";

const DEFAULT_BRUSH_COLOR = "#000000";
const DEFAULT_BACKGROUND_COLOR = "#ffffff";
const DEFAULT_SIZE = 6;

export const useAvatarDraw = (onSaved?: () => void) => {
  const app = useAppStore();
  const canvasRef = useRef<ReactSketchCanvasRef>(null);

  const [brushColor, setBrushColor] = useState<ColorLike>(DEFAULT_BRUSH_COLOR);
  const [backgroundColor, setBackgroundColor] = useState<ColorLike>(
    DEFAULT_BACKGROUND_COLOR
  );
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [eraserMode, setEraserModeState] = useState(false);
  const [emptyCanvas, setEmptyCanvas] = useState(true);
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);

  const setEraserMode = (enabled: boolean) => {
    setEraserModeState(enabled);
    canvasRef.current?.eraseMode(enabled);
  };

  const toggleEraser = () => setEraserMode(!eraserMode);

  const reset = () => {
    canvasRef.current?.resetCanvas();
    setBrushColor(DEFAULT_BRUSH_COLOR);
    setBackgroundColor(DEFAULT_BACKGROUND_COLOR);
    setSize(DEFAULT_SIZE);
    setEraserMode(false);
    setSelectedDraftId(null);
  };

  const { mutate: uploadAvatar, isPending: saving } = useMutation({
    mutationKey: ["upload-avatar"],
    mutationFn: async (avatar: string) => {
      const blob = await (await fetch(avatar)).blob();
      const file = new File([blob], "new-avatar.png", { type: "image/png" });

      const formData = new FormData();
      formData.append("avatar", file);
      return app.rest.patchFormData("@me", formData);
    },
    onSuccess: () => {
      if (selectedDraftId) app.drafts.deleteAvatarDraft(selectedDraftId);
      reset();
      onSaved?.();
    }
  });

  const onPathsChange = (paths: CanvasPath[]) => {
    setEmptyCanvas(paths.length === 0);
  };

  const save = async () => {
    const pngImage = await canvasRef.current?.exportImage("png");
    if (!pngImage) return;

    uploadAvatar(pngImage);
  };

  const saveDraft = async () => {
    const paths = await canvasRef.current?.exportPaths();
    const image = await canvasRef.current?.exportSvg();
    if (!paths || !image) return;

    app.drafts.saveAvatarDraft(image, paths);
  };

  const loadDraft = (id: string) => {
    const draft = app.drafts.getAvatarDraft(id);
    if (!draft) return;

    canvasRef.current?.clearCanvas();
    canvasRef.current?.loadPaths(draft.paths);
    setSelectedDraftId(id);
  };

  const deleteSelectedDraft = () => {
    if (selectedDraftId === null) return;

    app.drafts.deleteAvatarDraft(selectedDraftId);
    setSelectedDraftId(null);
    canvasRef.current?.clearCanvas();
  };

  const clear = () => canvasRef.current?.clearCanvas();
  const undo = () => canvasRef.current?.undo();
  const redo = () => canvasRef.current?.redo();

  return {
    canvasRef,
    brushColor,
    setBrushColor,
    backgroundColor,
    setBackgroundColor,
    size,
    setSize,
    eraserMode,
    setEraserMode,
    toggleEraser,
    emptyCanvas,
    selectedDraftId,
    saving,
    onPathsChange,
    save,
    saveDraft,
    loadDraft,
    deleteSelectedDraft,
    clear,
    undo,
    redo,
    reset
  };
};

export type AvatarDrawState = ReturnType<typeof useAvatarDraw>;
