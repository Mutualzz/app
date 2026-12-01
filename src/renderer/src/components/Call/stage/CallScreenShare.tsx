import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import { DesktopIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  userId: string;
  name: string;
  iconSize: number;
  onWatch?: () => void;
  onAspect?: (aspect: number) => void;
}

export const CallScreenShare = observer(
  ({ userId, name, iconSize, onWatch, onAspect }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const videoRef = useRef<HTMLVideoElement>(null);
    const [joining, setJoining] = useState(false);

    const isSelf = app.account?.id === userId;
    const stream = isSelf
      ? app.voice.getLocalScreenStream()
      : app.voice.getScreenStreamForUser(userId);

    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      return () => {
        video.srcObject = null;
      };
    }, [stream]);

    const reportAspect = () => {
      const video = videoRef.current;
      if (video?.videoWidth && video.videoHeight)
        onAspect?.(video.videoWidth / video.videoHeight);
    };

    const watch = async () => {
      setJoining(true);
      try {
        await app.voice.watchScreenShare(userId);
        onWatch?.();
      } catch {
        toast.error(t("voice.errors.watchStreamFailed"));
      } finally {
        setJoining(false);
      }
    };

    if (stream)
      return (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onLoadedMetadata={reportAspect}
          onResize={reportAspect}
          css={{
            width: "100%",
            height: "100%",
            display: "block",
            objectFit: "contain",
            backgroundColor: "#000"
          }}
        />
      );

    return (
      <Stack
        direction="column"
        alignItems="center"
        justifyContent="center"
        spacing={1.5}
        p={1}
      >
        <DesktopIcon size={iconSize} weight="fill" />
        {isSelf ? (
          <Typography level="body-sm" textAlign="center">
            {t("voice.startingScreenShare")}
          </Typography>
        ) : (
          <Button
            size="sm"
            color="success"
            disabled={joining || app.voice.connectionStatus !== "connected"}
            aria-label={`${t("voice.watchStream")}: ${name}`}
            onClick={(event) => {
              event.stopPropagation();
              void watch();
            }}
          >
            {t("voice.watchStream")}
          </Button>
        )}
      </Stack>
    );
  }
);
