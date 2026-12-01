import { useCallback, useRef, useState } from "react";

interface ElementSize {
  width: number;
  height: number;
}

export function useElementSize() {
  const observerRef = useRef<ResizeObserver | null>(null);
  const [size, setSize] = useState<ElementSize | null>(null);

  const ref = useCallback((element: HTMLElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(element);
    observerRef.current = observer;
  }, []);

  return { ref, size };
}
