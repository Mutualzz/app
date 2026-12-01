import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_IDLE_MS = 2500;

export function usePointerActivity(idleMs = DEFAULT_IDLE_MS) {
  const timerRef = useRef<number | undefined>(undefined);
  const [active, setActive] = useState(false);

  const onPointerMove = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setActive(true);
    timerRef.current = window.setTimeout(() => setActive(false), idleMs);
  }, [idleMs]);

  const onPointerLeave = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setActive(false);
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return { active, onPointerMove, onPointerLeave };
}
