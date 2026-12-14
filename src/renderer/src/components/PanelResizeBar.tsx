import { useAppStore } from "@hooks/useStores";
import { dynamicElevation, styled } from "@mutualzz/ui-core";
import { observer } from "mobx-react-lite";
import type { PointerEvent as ReactPointerEvent } from "react";

const HIT_AREA_WIDTH = 6;

const Handle = styled("div")<{
  edge: "left" | "right";
  disabled?: boolean;
  embossed?: boolean;
}>(({ theme, edge, disabled, embossed }) => ({
  position: "absolute",
  top: 0,
  bottom: 0,
  [edge]: 0,
  width: HIT_AREA_WIDTH,
  zIndex: 5,
  cursor: disabled ? "not-allowed" : "col-resize",
  touchAction: "none",
  userSelect: "none",
  display: "flex",
  justifyContent: edge === "left" ? "flex-start" : "flex-end",
  "&::after": {
    content: '""',
    width: 2,
    height: "100%",
    background: embossed
      ? dynamicElevation(theme.colors.surface, 4)
      : "transparent",
    transition: "background 120ms ease"
  },
  "&:hover::after, &[data-dragging='true']::after": disabled
    ? undefined
    : {
        background: theme.colors.primary
      }
}));

interface Props {
  edge: "left" | "right";
  width: number;
  onResize: (width: number) => void;
  onReset?: () => void;
  disabled?: boolean;
  measureParent?: boolean;
}

export const PanelResizeBar = observer(
  ({ edge, width, onResize, onReset, disabled, measureParent }: Props) => {
    const app = useAppStore();

    const startResize = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled || event.button !== 0) return;
      event.preventDefault();
      const handle = event.currentTarget;
      const startX = event.clientX;
      const startWidth = measureParent
        ? (handle.parentElement?.offsetWidth ?? width)
        : width;
      const direction = edge === "right" ? 1 : -1;

      handle.setPointerCapture(event.pointerId);
      handle.dataset.dragging = "true";
      document.body.style.cursor = "col-resize";

      const onMove = (moveEvent: PointerEvent) =>
        onResize(startWidth + (moveEvent.clientX - startX) * direction);

      const onUp = () => {
        handle.dataset.dragging = "false";
        document.body.style.cursor = "";
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    };

    return (
      <Handle
        role="separator"
        aria-orientation="vertical"
        aria-valuenow={Math.round(width)}
        edge={edge}
        disabled={disabled}
        embossed={!!app.settings?.preferEmbossed}
        onPointerDown={startResize}
        onDoubleClick={disabled ? undefined : onReset}
      />
    );
  }
);
