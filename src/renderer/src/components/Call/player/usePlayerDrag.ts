import { type PointerEvent, useRef, useState } from "react";
import type { PlayerPosition } from "./callPlayer.utils";

const DRAG_THRESHOLD = 5;

interface DragStart {
  pointerX: number;
  pointerY: number;
  position: PlayerPosition;
}

interface Options {
  position: PlayerPosition;
  clamp: (position: PlayerPosition) => PlayerPosition;
  onDrop: (position: PlayerPosition) => void;
  onPress: () => void;
}

export function usePlayerDrag({ position, clamp, onDrop, onPress }: Options) {
  const startRef = useRef<DragStart | null>(null);
  const draggedRef = useRef(false);
  const [dragPosition, setDragPosition] = useState<PlayerPosition | null>(null);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    draggedRef.current = false;
    startRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      position
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const start = startRef.current;
    if (!start) return;

    const deltaX = event.clientX - start.pointerX;
    const deltaY = event.clientY - start.pointerY;

    if (!draggedRef.current) {
      if (event.buttons === 0) {
        startRef.current = null;
        return;
      }
      if (Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return;
      draggedRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    setDragPosition(
      clamp({
        left: start.position.left + deltaX,
        top: start.position.top + deltaY
      })
    );
  };

  const onPointerEnd = () => {
    if (dragPosition) onDrop(dragPosition);
    startRef.current = null;
    setDragPosition(null);
  };

  const onClick = () => {
    if (!draggedRef.current) onPress();
    draggedRef.current = false;
  };

  return {
    position: dragPosition ?? position,
    dragging: dragPosition !== null,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onClick
    }
  };
}
