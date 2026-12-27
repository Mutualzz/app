import { useAppStore } from "@hooks/useStores";
import { useModal } from "@contexts/Modal.context";
import { observer } from "mobx-react-lite";
import { useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { isProfileNudgePending } from "../Onboarding/profileNudgeState";
import { PROFILE_NUDGE_MODAL_ID } from "../Onboarding/ProfileNudge";
import { findTourTarget, ProductTour, type TourStop } from "./ProductTour";

const MAIN_TOUR_STOPS: TourStop[] = [
  { target: "space-rail", placement: "right" },
  { target: "direct-messages", placement: "right" },
  { target: "create-explore", placement: "right" },
  { target: "channel-list", placement: "right" },
  { target: "inbox", placement: "bottom" },
  { target: "settings", placement: "top" }
];

export const ProductTourPrompt = observer(() => {
  const app = useAppStore();
  const { isModalOpen } = useModal();
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const [railReady, setRailReady] = useState(false);

  const waiting =
    !app.isGatewayReady ||
    !app.settings?.showTour ||
    app.needsOnboarding ||
    isProfileNudgePending() ||
    isModalOpen(PROFILE_NUDGE_MODAL_ID);

  useEffect(() => {
    setRailReady(false);
    if (waiting) return;
    const frame = requestAnimationFrame(() =>
      setRailReady(!!findTourTarget("direct-messages"))
    );
    return () => cancelAnimationFrame(frame);
  }, [waiting, pathname]);

  const close = useCallback(() => app.settings?.dismissTour(), [app]);
  const hide = useCallback(() => setRailReady(false), []);

  if (waiting || !railReady) return null;
  return (
    <ProductTour
      stops={MAIN_TOUR_STOPS}
      stopsKey="tour.stops"
      onClose={close}
      onTargetLost={hide}
    />
  );
});
