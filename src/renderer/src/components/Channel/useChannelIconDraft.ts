import { isCroppedByServer } from "@utils/jxl";
import type { Snowflake } from "@mutualzz/types";
import { cropImage } from "@utils/cropImage";
import { useCallback, useEffect, useState } from "react";
import type { Area, Point } from "react-easy-crop";

export type ChannelIconChange =
  | { type: "image"; file: File; previewUrl: string }
  | { type: "emoji"; emojiId: Snowflake | null; emojiName: string | null }
  | { type: "remove" };

export const useChannelIconDraft = () => {
  const [change, setChange] = useState<ChannelIconChange | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [rounded, setRounded] = useState(false);

  const previewUrl = change?.type === "image" ? change.previewUrl : null;

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const select = useCallback((nextChange: ChannelIconChange | null) => {
    setChange(nextChange);
    setCrop({ x: 0, y: 0 });
    setCroppedArea(null);
    setZoom(1);
    setRotation(0);
    setRounded(false);
  }, []);

  const appendTo = async (formData: FormData) => {
    if (change?.type === "emoji") {
      if (change.emojiId) formData.append("iconEmojiId", change.emojiId);
      if (change.emojiName) formData.append("iconEmojiName", change.emojiName);
    }
    if (change?.type !== "image") return;

    const file = croppedArea
      ? await cropImage(change.previewUrl, change.file, croppedArea, rotation)
      : change.file;

    formData.append("icon", file);
    if (isCroppedByServer(file) && croppedArea)
      formData.append("crop", JSON.stringify(croppedArea));
    if (rounded) formData.append("rounded", "true");
  };

  return {
    change,
    select,
    appendTo,
    crop,
    setCrop,
    setCroppedArea,
    zoom,
    setZoom,
    rotation,
    setRotation,
    rounded,
    setRounded
  };
};

export type ChannelIconDraft = ReturnType<typeof useChannelIconDraft>;
