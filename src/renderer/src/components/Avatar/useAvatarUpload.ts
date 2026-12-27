import { isCroppedByServer } from "@utils/jxl";
import { isSafetyFilterError } from "@utils/safetyFilter";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import { useMutation } from "@tanstack/react-query";
import { cropImage } from "@utils/cropImage";
import { useCallback, useState } from "react";
import type { Area } from "react-easy-crop";
import { useTranslation } from "react-i18next";

export const AVATAR_UPLOAD_MIN_ZOOM = 1;
export const AVATAR_UPLOAD_MAX_ZOOM = 3;

export const useAvatarUpload = (onSaved?: () => void) => {
  const { t } = useTranslation("settings");
  const app = useAppStore();

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(AVATAR_UPLOAD_MIN_ZOOM);
  const [rotation, setRotation] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reset = () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(null);
    setOriginalFile(null);
    setErrorMessage(null);
    setCroppedAreaPixels(null);
    setCrop({ x: 0, y: 0 });
    setZoom(AVATAR_UPLOAD_MIN_ZOOM);
    setRotation(0);
  };

  const { mutate: updateAvatar, isPending: saving } = useMutation({
    mutationKey: ["upload-avatar"],
    mutationFn: (data: FormData) => app.rest.patchFormData("@me", data),
    onSuccess: () => {
      reset();
      onSaved?.();
    },
    onError: (error: HttpException) => {
      if (isSafetyFilterError(error)) return;
      setErrorMessage(error.message ?? t("profile.avatar.upload.genericError"));
    }
  });

  const selectFile = (file: File | File[]) => {
    const fileToUse = Array.isArray(file) ? file[0] : file;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(URL.createObjectURL(fileToUse));
    setOriginalFile(fileToUse);
  };

  const onCropComplete = useCallback((_area: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const rotate = () => setRotation((previous) => previous + 90);

  const save = async (skipCrop = false) => {
    if (!originalFile || !imageUrl) return;

    let fileToUpload = originalFile;

    if (!skipCrop && croppedAreaPixels) {
      fileToUpload = await cropImage(
        imageUrl,
        originalFile,
        croppedAreaPixels,
        rotation
      );
    }

    const formData = new FormData();
    formData.append("avatar", fileToUpload);
    if (isCroppedByServer(fileToUpload))
      formData.append("crop", JSON.stringify(croppedAreaPixels));
    updateAvatar(formData);
  };

  return {
    imageUrl,
    croppedAreaPixels,
    crop,
    setCrop,
    zoom,
    setZoom,
    rotation,
    rotate,
    errorMessage,
    saving,
    selectFile,
    onCropComplete,
    save,
    reset
  };
};

export type AvatarUploadState = ReturnType<typeof useAvatarUpload>;
