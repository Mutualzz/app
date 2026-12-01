import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { PhoneIcon, PhoneSlashIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  channel: Channel;
}

export const CallJoinControls = observer(({ channel }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("chat");
  const ringing = app.calls.isRingingForMe(channel.id);

  const join = () =>
    void app.voice.join({
      spaceId: channel.spaceId ?? null,
      channelId: channel.id
    });

  return (
    <Paper
      variant="elevation"
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      direction="row"
      alignItems="center"
      spacing={1.5}
      px={1.5}
      py={1.5}
      borderRadius={12}
    >
      {ringing ? (
        <>
          <Button
            color="danger"
            startDecorator={<PhoneSlashIcon weight="fill" />}
            onClick={() => void app.calls.decline(channel.id)}
          >
            {t("call.decline")}
          </Button>
          <Button
            color="success"
            startDecorator={<PhoneIcon weight="fill" />}
            onClick={() => void app.calls.accept(channel.id)}
          >
            {t("call.accept")}
          </Button>
        </>
      ) : (
        <Button
          color="success"
          startDecorator={<PhoneIcon weight="fill" />}
          onClick={join}
        >
          {channel.spaceId ? t("voice.joinVoice") : t("call.join")}
        </Button>
      )}
    </Paper>
  );
});
