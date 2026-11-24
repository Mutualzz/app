import { useAppStore } from "@hooks/useStores";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

export const usePreviousAvatar = (onSaved?: () => void) => {
  const app = useAppStore();

  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);

  const { mutate: updateAvatar, isPending: saving } = useMutation({
    mutationKey: ["update-avatar"],
    mutationFn: (avatar: string) => app.rest.patch("@me", { avatar }),
    onSuccess: () => onSaved?.()
  });

  const { mutate: deleteAvatar, isPending: deleting } = useMutation({
    mutationKey: ["delete-previous-avatar"],
    mutationFn: (avatar: string) =>
      app.rest.delete<{ avatar: string }>("@me/previousAvatar", { avatar }),
    onSuccess: ({ avatar }) => {
      app.account?.removePreviousAvatar(avatar);
      setSelectedAvatar(null);
    }
  });

  const select = (avatar: string) => {
    if (saving || deleting) return;
    setSelectedAvatar(avatar);
  };

  const clearSelection = () => setSelectedAvatar(null);

  const save = () => {
    if (selectedAvatar === null) return;
    updateAvatar(selectedAvatar);
  };

  return {
    selectedAvatar,
    saving,
    deleting,
    select,
    clearSelection,
    save,
    deleteAvatar
  };
};

export type PreviousAvatarState = ReturnType<typeof usePreviousAvatar>;
