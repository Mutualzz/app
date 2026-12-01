import { createContext, useContext } from "react";

export type ModalCloseGuard = (proceed: () => void) => void;

interface ModalItemContextProps {
  requestClose: () => void;
  setCloseGuard: (guard: ModalCloseGuard | null) => void;
}

export const ModalItemContext = createContext<ModalItemContextProps | null>(
  null
);

export function useModalItem() {
  const modalItem = useContext(ModalItemContext);
  if (!modalItem)
    throw new Error(
      "useModalItem must be used within a modal opened by openModal"
    );

  return modalItem;
}
