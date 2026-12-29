import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { BotModal } from "./BotModal";

export const BotModalPrompt = observer(() => {
  const app = useAppStore();
  const { openModal, closeModal, isModalOpen } = useModal();
  const { modal } = app.interactions;

  useEffect(() => {
    if (!modal) return;

    const modalId = `bot-modal-${modal.id}`;
    if (isModalOpen(modalId)) return;

    openModal(
      modalId,
      <BotModal payload={modal} onClose={() => closeModal(modalId)} />
    );
    app.interactions.closeModal(modal.id);
  }, [app, modal, openModal, closeModal, isModalOpen]);

  return null;
});
