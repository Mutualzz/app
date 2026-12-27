import { useAppStore } from "@hooks/useStores";
import { observer } from "mobx-react-lite";
import { useCallback, useEffect, useState } from "react";
import { findTourTarget, ProductTour, type TourStop } from "./ProductTour";

const PROFILE_EDITOR_TOUR_STOPS: TourStop[] = [
  { target: "profile-add", placement: "right" },
  { target: "profile-layers", placement: "right" },
  { target: "profile-page", placement: "right" },
  { target: "profile-history", placement: "right" },
  { target: "profile-canvas", placement: "inside" },
  { target: "profile-toolbar", placement: "bottom" },
  { target: "profile-save", placement: "bottom" }
];

interface Props {
  ready: boolean;
}

export const ProfileEditorTour = observer(({ ready }: Props) => {
  const app = useAppStore();
  const [targetsReady, setTargetsReady] = useState(false);

  const waiting =
    !ready ||
    !app.isGatewayReady ||
    !app.settings ||
    app.settings.profileEditorTourSeen;

  useEffect(() => {
    if (waiting) return;
    const frame = requestAnimationFrame(() =>
      setTargetsReady(!!findTourTarget("profile-canvas"))
    );
    return () => cancelAnimationFrame(frame);
  }, [waiting]);

  const close = useCallback(
    () =>
      app.settings?.patchSettings(
        { profileEditorTourSeen: true },
        { sync: "immediate" }
      ),
    [app]
  );
  const hide = useCallback(() => setTargetsReady(false), []);

  if (waiting || !targetsReady) return null;
  return (
    <ProductTour
      stops={PROFILE_EDITOR_TOUR_STOPS}
      stopsKey="tour.profileEditor"
      onClose={close}
      onTargetLost={hide}
    />
  );
});
