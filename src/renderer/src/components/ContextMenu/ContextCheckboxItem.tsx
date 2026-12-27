import { ContextItem } from "@components/ContextItem";
import { Checkbox } from "@mutualzz/ui-web";
import type { ReactNode } from "react";

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

export const ContextCheckboxItem = ({ checked, onChange, children }: Props) => (
  <ContextItem
    closeOnClick={false}
    onClick={() => onChange(!checked)}
    endDecorator={
      <Checkbox
        color="neutral"
        checked={checked}
        tabIndex={-1}
        css={{ pointerEvents: "none" }}
      />
    }
  >
    {children}
  </ContextItem>
);
