import { useEffect, useId, useRef } from "react";
import { useSettingsDrafts } from "./SettingsDrafts.context";

interface Options {
  dirty: boolean;
  saving?: boolean;
  canSave?: boolean;
  onSave: () => void;
  onReset: () => void;
}

export const useSettingsDraft = ({
  dirty,
  saving = false,
  canSave = true,
  onSave,
  onReset
}: Options) => {
  const id = useId();
  const { setDraft } = useSettingsDrafts();
  const handlersRef = useRef({ onSave, onReset });

  useEffect(() => {
    handlersRef.current = { onSave, onReset };
  });

  useEffect(() => {
    if (!dirty) return;

    setDraft(id, {
      saving,
      canSave,
      onSave: () => handlersRef.current.onSave(),
      onReset: () => handlersRef.current.onReset()
    });

    return () => setDraft(id, null);
  }, [id, dirty, saving, canSave, setDraft]);
};
