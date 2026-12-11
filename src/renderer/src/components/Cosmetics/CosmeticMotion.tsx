import { useAppStore } from "@hooks/useStores";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { createContext, type ReactNode, useContext, useState } from "react";

const CosmeticHoverContext = createContext(false);

export const CosmeticHoverProvider = ({
  hovered,
  children
}: {
  hovered: boolean;
  children: ReactNode;
}) => {
  const parentHovered = useContext(CosmeticHoverContext);

  return (
    <CosmeticHoverContext.Provider value={parentHovered || hovered}>
      {children}
    </CosmeticHoverContext.Provider>
  );
};

export const CosmeticHoverScope = ({ children }: { children: ReactNode }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      css={{ display: "contents" }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <CosmeticHoverProvider hovered={hovered}>
        {children}
      </CosmeticHoverProvider>
    </div>
  );
};

export const useCosmeticMotionAllowed = () => {
  const app = useAppStore();
  const reducedMotion = usePrefersReducedMotion();
  return !reducedMotion && app.settings?.cosmeticAnimation !== "never";
};

export const useCosmeticAnimate = () => {
  const app = useAppStore();
  const motionAllowed = useCosmeticMotionAllowed();
  const hovered = useContext(CosmeticHoverContext);

  if (!motionAllowed) return false;
  return app.settings?.cosmeticAnimation !== "hover" || hovered;
};
