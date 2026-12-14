import {
  IconButton,
  Paper,
  Slider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  DotsSixVerticalIcon,
  GearIcon,
  PushPinIcon
} from "@phosphor-icons/react";
import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useRef,
  useState
} from "react";
import { OverlayTooltip } from "./OverlayTooltip";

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
const OPACITY_STORAGE_PREFIX = "overlay-opacity:";
const MIN_OPACITY_PERCENT = 20;
const MAX_OPACITY_PERCENT = 100;
const OPACITY_STEP_PERCENT = 5;
const SETTINGS_WIDTH = "14rem";

function readSavedPin(widgetId: string, fallback: boolean) {
  const saved = localStorage.getItem(PIN_STORAGE_PREFIX + widgetId);
  if (saved === "true") return true;
  if (saved === "false") return false;
  return fallback;
}

function readSavedOpacity(widgetId: string) {
  const saved = Number(localStorage.getItem(OPACITY_STORAGE_PREFIX + widgetId));
  if (!Number.isFinite(saved) || saved <= 0) return MAX_OPACITY_PERCENT;
  return Math.min(Math.max(saved, MIN_OPACITY_PERCENT), MAX_OPACITY_PERCENT);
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
    if (
      key.startsWith(STORAGE_PREFIX) ||
      key.startsWith(PIN_STORAGE_PREFIX) ||
      key.startsWith(OPACITY_STORAGE_PREFIX)
    )
      localStorage.removeItem(key);
  }
}

function clampRatio(value: number) {
  return Math.min(Math.max(value, 0), 1);
}

export interface OverlayWidgetLabels {
  title: string;
  pin: string;
  unpin: string;
  settings: string;
  opacity: string;
  move: string;
}

interface Props {
  widgetId: string;
  defaultPosition: PositionRatio;
  defaultPinned: boolean;
  interactive: boolean;
  isEmpty: boolean;
  placeholderIcon: ReactNode;
  labels: OverlayWidgetLabels | null;
  children: ReactNode;
}

export function OverlayDraggable({
  widgetId,
  defaultPosition,
  defaultPinned,
  interactive,
  isEmpty,
  placeholderIcon,
  labels,
  children
}: Props) {
  const { theme } = useTheme();
  const [pinned, setPinned] = useState(() =>
    readSavedPin(widgetId, defaultPinned)
  );
  const [opacityPercent, setOpacityPercent] = useState(() =>
    readSavedOpacity(widgetId)
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [position, setPosition] = useState(() =>
    readSavedPosition(widgetId, defaultPosition)
  );
  const latestPosition = useRef(position);
  const dragStart = useRef<DragStart | null>(null);
  const widgetRef = useRef<HTMLDivElement>(null);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, a, input")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      ...latestPosition.current
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    const widget = widgetRef.current;
    const area = widget?.parentElement;
    if (!start || !widget || !area) return;

    const maxX = area.clientWidth - widget.offsetWidth;
    const maxY = area.clientHeight - widget.offsetHeight;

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

  const changeOpacity = (nextPercent: number) => {
    setOpacityPercent(nextPercent);
    localStorage.setItem(
      OPACITY_STORAGE_PREFIX + widgetId,
      String(nextPercent)
    );
  };

  if (!interactive && (isEmpty || !pinned)) return null;

  const header = interactive && (
    <Paper
      variant="outlined"
      elevation={2}
      borderRadius={8}
      px={1}
      py={0.5}
      direction="row"
      alignItems="center"
      spacing={1}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      aria-label={labels?.move}
      css={{ cursor: "grab", touchAction: "none", userSelect: "none" }}
    >
      <DotsSixVerticalIcon
        weight="bold"
        color={theme.typography.colors.muted}
      />
      <Typography
        level="label-sm"
        flex={1}
        minWidth={0}
        whiteSpace="nowrap"
        overflow="hidden"
        textOverflow="ellipsis"
      >
        {labels?.title}
      </Typography>
      <OverlayTooltip label={labels?.settings}>
        <IconButton
          variant={settingsOpen ? "soft" : "plain"}
          color="neutral"
          size="sm"
          aria-label={labels?.settings}
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen((open) => !open)}
        >
          <GearIcon weight="fill" />
        </IconButton>
      </OverlayTooltip>
      <OverlayTooltip label={pinned ? labels?.unpin : labels?.pin}>
        <IconButton
          variant={pinned ? "solid" : "plain"}
          color={pinned ? "primary" : "neutral"}
          size="sm"
          aria-label={pinned ? labels?.unpin : labels?.pin}
          aria-pressed={pinned}
          onClick={togglePinned}
        >
          <PushPinIcon weight={pinned ? "fill" : "regular"} />
        </IconButton>
      </OverlayTooltip>
    </Paper>
  );

  const settings = interactive && settingsOpen && (
    <Paper
      variant="outlined"
      elevation={2}
      borderRadius={8}
      p={2}
      direction="column"
      spacing={1}
      width={SETTINGS_WIDTH}
    >
      <Stack direction="row" justifyContent="space-between">
        <Typography level="label-sm">{labels?.opacity}</Typography>
        <Typography level="body-sm" textColor="muted">
          {opacityPercent}%
        </Typography>
      </Stack>
      <Slider
        min={MIN_OPACITY_PERCENT}
        max={MAX_OPACITY_PERCENT}
        step={OPACITY_STEP_PERCENT}
        value={opacityPercent}
        onChange={(_, next) => {
          if (typeof next === "number") changeOpacity(next);
        }}
      />
    </Paper>
  );

  return (
    <div
      style={{
        position: "fixed",
        inset: theme.spacing(4),
        pointerEvents: "none"
      }}
    >
      <div
        ref={widgetRef}
        style={{
          position: "absolute",
          left: `${position.xRatio * 100}%`,
          top: `${position.yRatio * 100}%`,
          transform: `translate(-${position.xRatio * 100}%, -${position.yRatio * 100}%)`,
          pointerEvents: "auto",
          display: "flex",
          flexDirection: "column",
          gap: theme.spacing(1)
        }}
      >
        {header}
        {settings}
        <div style={{ opacity: opacityPercent / 100 }}>
          {isEmpty ? (
            <Paper
              variant="outlined"
              elevation={2}
              borderRadius={8}
              p={2}
              justifyContent="center"
              css={{ borderStyle: "dashed" }}
            >
              {placeholderIcon}
            </Paper>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
