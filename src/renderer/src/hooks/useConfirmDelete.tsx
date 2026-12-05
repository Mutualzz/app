import { DeleteConfirm } from "@components/Modals/DeleteConfirm";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";

interface ConfirmDeleteOptions {
  event?: { shiftKey: boolean };
  modalId: string;
  title: string;
  description: string;
  onConfirm: () => unknown;
}

export const useConfirmDelete = () => {
  const app = useAppStore();
  const { openModal } = useModal();

  return ({
    event,
    modalId,
    title,
    description,
    onConfirm
  }: ConfirmDeleteOptions) => {
    if (!app.confirmDeletes || event?.shiftKey) {
      Promise.resolve(onConfirm()).catch(() => {
        return;
      });
      return;
    }

    openModal(
      modalId,
      <DeleteConfirm
        title={title}
        description={description}
        onConfirm={onConfirm}
      />
    );
  };
};
