import { IconButton, Paper, useTheme } from "@mutualzz/ui-web";
import { PushPinIcon } from "@phosphor-icons/react";
import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useRef,
  useState
} from "react";

interface PositionRatio {
  xRatio: number;
  yRatio: number;
}

interface DragStart extends PositionRatio {
  pointerX: number;
  pointerY: number;
}

const STORAGE_PREFIX = "overlay-position:";
const PIN_STORAGE_PREFIX = "overlay-pin:";

function readSavedPin(widgetId: string, fallback: boolean) {
  const saved = localStorage.getItem(PIN_STORAGE_PREFIX + widgetId);
  if (saved === "true") return true;
  if (saved === "false") return false;
  return fallback;
}

function readSavedPosition(
  widgetId: string,
  fallback: PositionRatio
): PositionRatio {
  try {
    const saved = localStorage.getItem(STORAGE_PREFIX + widgetId);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved) as Partial<PositionRatio>;
    if (typeof parsed.xRatio !== "number" || typeof parsed.yRatio !== "number")
      return fallback;
    return { xRatio: parsed.xRatio, yRatio: parsed.yRatio };
  } catch {
    return fallback;
  }
}

export function clearSavedWidgets() {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(STORAGE_PREFIX) || key.startsWith(PIN_STORAGE_PREFIX))
      localStorage.removeItem(key);
  }
}

function clampRatio(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

interface Props {
  widgetId: string;
  defaultPosition: PositionRatio;
  defaultPinned: boolean;
  interactive: boolean;
  isEmpty: boolean;
  opacity: number;
  placeholderIcon: ReactNode;
  pinLabel?: string;
  unpinLabel?: string;
  children: ReactNode;
}

export function OverlayDraggable({
  widgetId,
  defaultPosition,
  defaultPinned,
  interactive,
  isEmpty,
  opacity,
  placeholderIcon,
  pinLabel,
  unpinLabel,
  children
}: Props) {
  const { theme } = useTheme();
  const [pinned, setPinned] = useState(() =>
    readSavedPin(widgetId, defaultPinned)
  );
  const [position, setPosition] = useState(() =>
    readSavedPosition(widgetId, defaultPosition)
  );
  const latestPosition = useRef(position);
  const dragStart = useRef<DragStart | null>(null);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, a")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      ...latestPosition.current
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    const area = event.currentTarget.parentElement;
    if (!start || !area) return;

    const maxX = area.clientWidth - event.currentTarget.offsetWidth;
    const maxY = area.clientHeight - event.currentTarget.offsetHeight;

    const nextPosition = {
      xRatio:
        maxX > 0
          ? clampRatio(
              (start.xRatio * maxX + event.clientX - start.pointerX) / maxX
            )
          : 0,
      yRatio:
        maxY > 0
          ? clampRatio(
              (start.yRatio * maxY + event.clientY - start.pointerY) / maxY
            )
          : 0
    };

    latestPosition.current = nextPosition;
    setPosition(nextPosition);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    dragStart.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
    localStorage.setItem(
      STORAGE_PREFIX + widgetId,
      JSON.stringify(latestPosition.current)
    );
  };

  const togglePinned = () => {
    const nextPinned = !pinned;
    setPinned(nextPinned);
    localStorage.setItem(PIN_STORAGE_PREFIX + widgetId, String(nextPinned));
  };

  if (!interactive && (isEmpty || !pinned)) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: theme.spacing(4),
        pointerEvents: "none"
      }}
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          position: "absolute",
          left: `${position.xRatio * 100}%`,
          top: `${position.yRatio * 100}%`,
          transform: `translate(-${position.xRatio * 100}%, -${position.yRatio * 100}%)`,
          pointerEvents: "auto",
          touchAction: "none",
          opacity,
          cursor: interactive ? "grab" : undefined
        }}
      >
        {isEmpty ? (
          <Paper
            variant="outlined"
            elevation={2}
            borderRadius={8}
            p={2}
            css={{ borderStyle: "dashed" }}
          >
            {placeholderIcon}
          </Paper>
        ) : (
          children
        )}
        {interactive && (
          <IconButton
            variant="solid"
            color="neutral"
            size="sm"
            aria-label={pinned ? unpinLabel : pinLabel}
            aria-pressed={pinned}
            onClick={togglePinned}
            css={{
              position: "absolute",
              top: theme.spacing(-3),
              right: theme.spacing(-3)
            }}
          >
            <PushPinIcon weight={pinned ? "fill" : "regular"} />
          </IconButton>
        )}
      </div>
    </div>
  );
}
