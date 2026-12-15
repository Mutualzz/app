import type { ProfileImageBlock } from "@mutualzz/types";

export const PROFILE_IMAGE_DEFAULT_FOCUS = 50;

type CroppableBlock = Pick<
  ProfileImageBlock,
  "objectFit" | "focusX" | "focusY" | "zoom"
>;

export const getProfileImageCrop = (block: CroppableBlock) => ({
  focusX: block.focusX ?? PROFILE_IMAGE_DEFAULT_FOCUS,
  focusY: block.focusY ?? PROFILE_IMAGE_DEFAULT_FOCUS,
  zoom: block.zoom ?? 1
});

export const isProfileImageCroppable = (block: CroppableBlock) =>
  (block.objectFit ?? "cover") === "cover";

export const profileImageMediaCss = (block: CroppableBlock) => {
  const objectFit = block.objectFit ?? "cover";
  if (!isProfileImageCroppable(block))
    return { width: "100%", height: "100%", objectFit };

  const { focusX, focusY, zoom } = getProfileImageCrop(block);
  const origin = `${focusX}% ${focusY}%`;

  return {
    width: "100%",
    height: "100%",
    objectFit,
    objectPosition: origin,
    transformOrigin: origin,
    transform: zoom > 1 ? `scale(${zoom})` : undefined
  };
};
