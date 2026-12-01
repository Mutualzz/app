import { type ModalStackItem, useModal } from "@contexts/Modal.context";
import {
  type ModalCloseGuard,
  ModalItemContext
} from "@contexts/ModalItem.context";
import { Modal, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useMemo, useRef } from "react";

interface ModalItemProps {
  modal: ModalStackItem;
  index: number;
  isTop: boolean;
}

const ModalItem = ({ modal, index, isTop }: ModalItemProps) => {
  const { theme } = useTheme();
  const { closeModal } = useModal();
  const closeGuardRef = useRef<ModalCloseGuard | null>(null);

  const modalItem = useMemo(() => {
    const close = () => closeModal(modal.id);

    return {
      requestClose: () => {
        if (closeGuardRef.current) closeGuardRef.current(close);
        else close();
      },
      setCloseGuard: (guard: ModalCloseGuard | null) => {
        closeGuardRef.current = guard;
      }
    };
  }, [closeModal, modal.id]);

  return (
    <Modal
      {...modal.props}
      open={true}
      disableEnforceFocus={!isTop}
      disableAutoFocus={!isTop}
      disableEscapeKeyDown={
        !isTop || Boolean(modal.props?.disableEscapeKeyDown)
      }
      disableBackdropClick={Boolean(modal.props?.disableBackdropClick)}
      onClose={isTop ? modalItem.requestClose : undefined}
      hideBackdrop={!isTop}
      keepMounted
      css={{
        zIndex: theme.zIndex.modal + index,
        pointerEvents: isTop ? "auto" : "none",
        ...modal.props?.css
      }}
      aria-hidden={!isTop}
      tabIndex={isTop ? 0 : -1}
    >
      <ModalItemContext.Provider value={modalItem}>
        {modal.content}
      </ModalItemContext.Provider>
    </Modal>
  );
};

export const ModalRoot = observer(() => {
  const { modals } = useModal();

  if (modals.length === 0) return null;

  return (
    <>
      {modals.map((modal, index) => (
        <ModalItem
          key={`modal-${modal.key}`}
          modal={modal}
          index={index}
          isTop={index === modals.length - 1}
        />
      ))}
    </>
  );
});
