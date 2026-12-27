import { ImageFormat, type ProfileImageBlock } from "@mutualzz/types";
import {
  isProfileImageVideoUrl,
  resolveProfileBackgroundFill,
  resolveProfileBlockCornerRadius,
  resolveProfileImageBlockUrl
} from "@mutualzz/ui-core";
import type { UserProfile } from "@stores/objects/UserProfile";
import { profileImageMediaCss } from "@components/Profile/shared/profileImageCrop.utils";

export const ProfileImageBlockView = ({
  block,
  profile
}: {
  block: ProfileImageBlock;
  profile: UserProfile;
}) => {
  const displayUrl = block.src
    ? resolveProfileImageBlockUrl(block.src, (hash, animated) =>
        profile.constructBlockImageUrl(hash, ImageFormat.WebP, 512, animated)
      )
    : null;
  const isVideo = displayUrl ? isProfileImageVideoUrl(displayUrl) : false;
  const mediaCss = profileImageMediaCss(block);
  const cornerRadius = resolveProfileBlockCornerRadius(block, "desktop");
  const customBackground = block.backgroundColor?.trim() || null;

  return (
    <div
      css={{
        width: "100%",
        height: "100%",
        borderRadius: cornerRadius,
        overflow: "hidden",
        background: customBackground
          ? resolveProfileBackgroundFill(customBackground, "transparent")
          : "rgba(0,0,0,0.15)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}
    >
      {displayUrl &&
        (isVideo ? (
          <video
            src={displayUrl}
            autoPlay
            loop
            muted
            playsInline
            css={mediaCss}
          />
        ) : (
          <img src={displayUrl} alt="" draggable={false} css={mediaCss} />
        ))}
    </div>
  );
};
