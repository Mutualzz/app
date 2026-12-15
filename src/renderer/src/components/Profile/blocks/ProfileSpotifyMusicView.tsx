import type { ProfileMusicBlock } from "@mutualzz/types";
import {
  resolveProfileBackgroundFill,
  resolveProfileBlockCornerRadius
} from "@mutualzz/ui-core";
import { getSpotifyTrackId } from "@mutualzz/validators";
import { useTranslation } from "react-i18next";

interface Props {
  block: ProfileMusicBlock;
  interactive: boolean;
}

export const ProfileSpotifyMusicView = ({ block, interactive }: Props) => {
  const { t } = useTranslation("settings");
  const trackId = block.spotifyUrl ? getSpotifyTrackId(block.spotifyUrl) : null;
  const cornerRadius = resolveProfileBlockCornerRadius(block, "desktop");
  const customBackground = block.backgroundColor?.trim() || null;

  if (!trackId) return null;

  return (
    <div
      css={{
        width: "100%",
        height: "100%",
        borderRadius: cornerRadius,
        overflow: "hidden",
        background: customBackground
          ? resolveProfileBackgroundFill(customBackground, "transparent")
          : "transparent"
      }}
    >
      <iframe
        title={t("profile.music.spotifyPlayer")}
        src={`https://open.spotify.com/embed/track/${trackId}`}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        css={{
          width: "100%",
          height: "100%",
          border: 0,
          display: "block",
          pointerEvents: interactive ? "auto" : "none"
        }}
      />
    </div>
  );
};
