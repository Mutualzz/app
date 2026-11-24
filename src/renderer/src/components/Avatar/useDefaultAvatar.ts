import { useAppStore } from "@hooks/useStores";
import { type ColorLike, createColor, randomColor } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-web";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

export const DEFAULT_AVATAR_TYPES = [0, 1, 2, 3, 4, 5];

export const useDefaultAvatar = (onSaved?: () => void) => {
  const app = useAppStore();
  const { theme } = useTheme();

  const [selectedType, setSelectedType] = useState<number | null>(null);
  const [customColor, setCustomColor] = useState<ColorLike | null>(null);

  const backgroundIsLight = customColor
    ? createColor(customColor).isLight()
    : theme.type === "light";
  const version: "light" | "dark" = backgroundIsLight ? "dark" : "light";

  const { mutate: updateAvatar, isPending: saving } = useMutation({
    mutationKey: ["update-avatar"],
    mutationFn: (type: number) =>
      app.rest.patch("@me", {
        defaultAvatar: { type, color: customColor ?? null },
        avatar: null
      }),
    onSuccess: () => onSaved?.()
  });

  const select = (type: number) => {
    if (saving) return;
    setSelectedType(type);
  };

  const clearSelection = () => setSelectedType(null);

  const toggleCustomColor = () =>
    setCustomColor(customColor ? null : randomColor("hex"));

  const save = () => {
    if (selectedType === null) return;
    updateAvatar(selectedType);
  };

  return {
    selectedType,
    customColor,
    setCustomColor,
    toggleCustomColor,
    version,
    saving,
    select,
    clearSelection,
    save
  };
};

export type DefaultAvatarState = ReturnType<typeof useDefaultAvatar>;
