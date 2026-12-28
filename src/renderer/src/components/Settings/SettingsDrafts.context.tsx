import { ProfileLeaveConfirm } from "@components/Profile/editor/ProfileLeaveConfirm";
import { useModal } from "@contexts/Modal.context";
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useState
} from "react";
import type { SettingsDraft } from "./Settings.types";

interface SettingsDraftsContextProps {
  drafts: SettingsDraft[];
  isDirty: boolean;
  setDraft: (id: string, draft: SettingsDraft | null) => void;
  leave: (proceed: () => void) => void;
}

const LEAVE_MODAL_ID = "settings-leave";

export const SettingsDraftsContext =
  createContext<SettingsDraftsContextProps | null>(null);

export const useSettingsDraftsState = (): SettingsDraftsContextProps => {
  const { openModal } = useModal();
  const [draftsById, setDraftsById] = useState<Record<string, SettingsDraft>>(
    {}
  );

  const drafts = useMemo(() => Object.values(draftsById), [draftsById]);
  const isDirty = drafts.length > 0;

  const setDraft = useCallback((id: string, draft: SettingsDraft | null) => {
    setDraftsById((previous) => {
      const { [id]: _removed, ...others } = previous;
      return draft ? { ...others, [id]: draft } : others;
    });
  }, []);

  const leave = useCallback(
    (proceed: () => void) => {
      if (!isDirty) {
        proceed();
        return;
      }

      openModal(LEAVE_MODAL_ID, <ProfileLeaveConfirm onConfirm={proceed} />);
    },
    [isDirty, openModal]
  );

  return useMemo(
    () => ({ drafts, isDirty, setDraft, leave }),
    [drafts, isDirty, setDraft, leave]
  );
};

export const SettingsDraftsProvider = ({ children }: PropsWithChildren) => (
  <SettingsDraftsContext value={useSettingsDraftsState()}>
    {children}
  </SettingsDraftsContext>
);

export function useSettingsDrafts() {
  const settingsDrafts = useContext(SettingsDraftsContext);
  if (!settingsDrafts)
    throw new Error(
      "useSettingsDrafts must be used within a SettingsDraftsProvider"
    );

  return settingsDrafts;
}
