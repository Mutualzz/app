import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { Popover, Slider, Stack, Typography } from "@mutualzz/ui-web";
import { SpeakerHighIcon, SpeakerSlashIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const MAX_STREAM_VOLUME = 200;

interface Props {
  userId: string;
}

export const CallStreamVolume = observer(({ userId }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");

  const muted = app.voice.isScreenStreamMuted(userId);
  const volume = app.voice.getScreenStreamVolume(userId);
  const label = t("voice.controls.streamVolume");
  const icon = muted ? (
    <SpeakerSlashIcon weight="fill" />
  ) : (
    <SpeakerHighIcon weight="fill" />
  );

  return (
    <Popover
      placement="bottom"
      closeOnInteract={false}
      elevation={app.settings?.preferEmbossed ? 5 : 2}
      p={2.5}
      css={{ width: "14rem" }}
      trigger={
        <Tooltip content={label}>
          <IconButton size="sm" aria-label={label}>
            {icon}
          </IconButton>
        </Tooltip>
      }
    >
      <Stack direction="row" alignItems="center" spacing={2} width="100%">
        <IconButton
          size="sm"
          aria-label={t("voice.controls.muteStream")}
          aria-pressed={muted}
          onClick={() => app.voice.toggleScreenStreamMuted(userId)}
        >
          {icon}
        </IconButton>
        <Slider
          min={0}
          max={MAX_STREAM_VOLUME}
          color="neutral"
          value={volume}
          disabled={muted}
          aria-label={label}
          onChange={(_, value) => {
            if (typeof value === "number")
              app.voice.setScreenStreamVolume(userId, value);
          }}
        />
        <Typography
          level="body-xs"
          textColor="muted"
          textAlign="right"
          css={{ minWidth: 36, fontVariantNumeric: "tabular-nums" }}
        >
          {volume}%
        </Typography>
      </Stack>
    </Popover>
  );
});
