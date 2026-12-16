import { useCallback, useEffect, useRef, useState } from "react";

export const useSoundPreview = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlayingId(null);
  }, []);

  const toggle = useCallback(
    (id: string, url: string, volume: number) => {
      const wasPlaying = playingId === id;
      stop();
      if (wasPlaying) return;

      const audio = new Audio(url);
      audio.volume = Math.min(Math.max(volume, 0), 1);
      audio.onended = () => {
        if (audioRef.current === audio) stop();
      };
      audioRef.current = audio;
      setPlayingId(id);
      void audio.play().catch(() => stop());
    },
    [playingId, stop]
  );

  useEffect(() => stop, [stop]);

  return { playingId, toggle, stop };
};
