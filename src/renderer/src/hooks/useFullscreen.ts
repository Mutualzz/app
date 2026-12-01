import { useCallback, useEffect, useState } from "react";

const leaveFullscreen = () => {
  if (document.fullscreenElement) void document.exitFullscreen();
};

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      leaveFullscreen();
    };
  }, [isFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      leaveFullscreen();
      return;
    }

    try {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } catch {
      setIsFullscreen(false);
    }
  }, []);

  return { isFullscreen, toggleFullscreen };
}
