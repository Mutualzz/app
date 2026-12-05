import type { APIChangelog } from "@mutualzz/types";
import { useEffect, useState } from "react";

export interface ChangelogDraft {
  title: string;
  body: string;
  desktopVersion: string;
  desktopRustVersion: string;
  mobileVersion: string;
}

const emptyDraft: ChangelogDraft = {
  title: "",
  body: "",
  desktopVersion: "",
  desktopRustVersion: "",
  mobileVersion: ""
};

export const CHANGELOG_PREVIEW_ID = "changelog-preview";

export const useChangelogDraft = () => {
  const [draft, setDraft] = useState<ChangelogDraft>(emptyDraft);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!imageFile) {
      setImagePreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setImagePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const updateDraft = (changes: Partial<ChangelogDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  const resetDraft = () => {
    setDraft(emptyDraft);
    setImageFile(null);
  };

  const hasVersion =
    !!draft.desktopVersion.trim() ||
    !!draft.desktopRustVersion.trim() ||
    !!draft.mobileVersion.trim();

  const canPublish = !!draft.title.trim() && !!draft.body.trim() && hasVersion;

  const toFormData = () => {
    const formData = new FormData();
    formData.append("title", draft.title.trim());
    formData.append("body", draft.body.trim());
    if (draft.desktopVersion.trim())
      formData.append("desktopVersion", draft.desktopVersion.trim());
    if (draft.desktopRustVersion.trim())
      formData.append("desktopRustVersion", draft.desktopRustVersion.trim());
    if (draft.mobileVersion.trim())
      formData.append("mobileVersion", draft.mobileVersion.trim());
    if (imageFile) formData.append("image", imageFile);
    return formData;
  };

  const now = new Date();
  const previewChangelog: APIChangelog = {
    id: CHANGELOG_PREVIEW_ID,
    title: draft.title.trim(),
    body: draft.body.trim(),
    imageUrl: imagePreviewUrl,
    authorId: "0",
    desktopVersion: draft.desktopVersion.trim() || null,
    desktopRustVersion: draft.desktopRustVersion.trim() || null,
    mobileVersion: draft.mobileVersion.trim() || null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now
  };

  return {
    draft,
    updateDraft,
    imageFile,
    setImageFile,
    resetDraft,
    canPublish,
    toFormData,
    previewChangelog
  };
};

export type ChangelogDraftState = ReturnType<typeof useChangelogDraft>;
