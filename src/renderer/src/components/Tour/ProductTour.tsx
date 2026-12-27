import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useEffect, useId, useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../Button";
import { Paper } from "../Paper";
import { createPortal } from "react-dom";
import { WINDOW_TITLEBAR_ZINDEX } from "@app-types";

export type TourPlacement = "right" | "bottom" | "top" | "inside";

export interface TourStop {
  target: string;
  placement: TourPlacement;
}

const CARD_WIDTH = 300;

export const findTourTarget = (target: string) =>
  document.querySelector<HTMLElement>(`[data-tour="${target}"]`);

const isOnScreen = (target: string) => {
  const rect = findTourTarget(target)?.getBoundingClientRect();
  return !!rect && rect.width > 0 && rect.height > 0;
};

const cardPosition = (placement: TourPlacement, rect: DOMRect, gap: string) => {
  if (placement === "inside")
    return {
      top: `calc(${rect.top}px + ${gap})`,
      left: `calc(${rect.left}px + ${gap})`
    };
  if (placement === "bottom")
    return {
      top: `calc(${rect.bottom}px + ${gap})`,
      right: window.innerWidth - rect.right
    };
  if (placement === "top")
    return {
      bottom: `calc(${window.innerHeight - rect.top}px + ${gap})`,
      left: rect.left
    };
  const lowerHalf = rect.top > window.innerHeight / 2;
  return {
    left: `calc(${rect.right}px + ${gap})`,
    ...(lowerHalf
      ? { bottom: window.innerHeight - rect.bottom }
      : { top: rect.top })
  };
};

interface Props {
  stops: TourStop[];
  stopsKey: string;
  onClose: () => void;
  onTargetLost: () => void;
}

export const ProductTour = ({
  stops: allStops,
  stopsKey,
  onClose,
  onTargetLost
}: Props) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const prefersReducedMotion = usePrefersReducedMotion();
  const titleId = useId();
  const bodyId = useId();
  const [stops] = useState(() =>
    allStops.filter((stop) => isOnScreen(stop.target))
  );
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const stop = stops[index];
  const isLast = index === stops.length - 1;

  useEffect(() => {
    if (stops.length === 0) onClose();
  }, [stops.length, onClose]);

  useLayoutEffect(() => {
    if (!stop) return;
    const element = findTourTarget(stop.target);
    if (!element) return;

    const measure = () => setRect(element.getBoundingClientRect());

    measure();

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(element);

    window.addEventListener("resize", measure);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stop]);

  useEffect(() => {
    if (!stop) return;
    const mutationObserver = new MutationObserver(() => {
      if (!findTourTarget(stop.target)) onTargetLost();
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });
    return () => mutationObserver.disconnect();
  }, [stop, onTargetLost]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  if (!stop || !rect) return null;

  const transition = prefersReducedMotion ? undefined : "all 0.2s ease";

  return createPortal(
    <div
      css={{
        position: "fixed",
        inset: 0,
        zIndex: WINDOW_TITLEBAR_ZINDEX,
        WebkitAppRegion: "no-drag",
        userSelect: "none"
      }}
    >
      <div
        css={{
          position: "fixed",
          top: `calc(${rect.top}px - ${theme.spacing(1)})`,
          left: `calc(${rect.left}px - ${theme.spacing(1)})`,
          width: `calc(${rect.width}px + ${theme.spacing(2)})`,
          height: `calc(${rect.height}px + ${theme.spacing(2)})`,
          borderRadius: 12,
          boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.6)",
          pointerEvents: "none",
          transition
        }}
      />
      <Paper
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        direction="column"
        borderRadius={12}
        elevation={5}
        p={2.5}
        css={{
          position: "fixed",
          width: CARD_WIDTH,
          transition,
          ...cardPosition(stop.placement, rect, theme.spacing(2))
        }}
      >
        <Stack direction="column" spacing={1.5}>
          <Typography id={titleId} level="title-md" fontWeight="bold">
            {t(`${stopsKey}.${stop.target}.title`)}
          </Typography>
          <Typography id={bodyId} level="body-sm" textColor="muted">
            {t(`${stopsKey}.${stop.target}.body`)}
          </Typography>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
          >
            <Typography level="body-xs" textColor="muted">
              {t("tour.progress", {
                current: index + 1,
                total: stops.length
              })}
            </Typography>
            <Stack direction="row" spacing={1}>
              {!isLast && (
                <Button
                  size="sm"
                  variant="plain"
                  color="neutral"
                  onClick={onClose}
                >
                  {t("tour.skip")}
                </Button>
              )}
              {index > 0 && (
                <Button
                  size="sm"
                  variant="soft"
                  color="neutral"
                  onClick={() => setIndex(index - 1)}
                >
                  {t("tour.back")}
                </Button>
              )}
              <Button
                key={index}
                size="sm"
                autoFocus
                onClick={isLast ? onClose : () => setIndex(index + 1)}
              >
                {isLast ? t("tour.done") : t("tour.next")}
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Paper>
    </div>,
    document.body
  );
};
