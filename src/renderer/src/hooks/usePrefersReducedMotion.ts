import { useReducedMotion } from "motion/react";
import { useAppStore } from "@hooks/useStores";

export const usePrefersReducedMotion = () => {
  const app = useAppStore();
  const systemReducedMotion = useReducedMotion();
  return !!systemReducedMotion || !!app.settings?.reducedMotion;
};
