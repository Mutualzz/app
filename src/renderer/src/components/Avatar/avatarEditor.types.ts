export type AvatarEditorMethod = "upload" | "draw" | "avatars" | "previous";

export const isAvatarEditorMethod = (
  value: unknown
): value is AvatarEditorMethod =>
  value === "upload" ||
  value === "draw" ||
  value === "avatars" ||
  value === "previous";
