import { ProfileLeaveConfirm } from "@components/Profile/editor/ProfileLeaveConfirm";
import { useModal } from "@contexts/Modal.context";
import { isElectron } from "@utils/index";
import { useEffect } from "react";

export const APP_LEAVE_MODAL_ID = "app-leave";

export const AppLeavePrompt = () => {
  const { openModal, isModalOpen } = useModal();

  useEffect(() => {
    if (!isElectron || !window.api) return;

    return window.api.window.onLeaveBlocked(() => {
      if (isModalOpen(APP_LEAVE_MODAL_ID)) return;
      openModal(
        APP_LEAVE_MODAL_ID,
        <ProfileLeaveConfirm
          onConfirm={() => void window.api.window.confirmLeave()}
        />
      );
    });
  }, [openModal, isModalOpen]);

  return null;
};
