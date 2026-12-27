import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  nameClipCss,
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { PhoneIcon, PhoneSlashIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

const CARD_TOP = 88;
const CARD_RIGHT = 16;
const CARD_WIDTH = 300;
interface Props {
  channelId: string;
}

const IncomingCallContent = observer(({ channelId }: Props) => {
  const app = useAppStore();
  const navigate = useNavigate();
  const { t } = useTranslation("chat");

  useEffect(() => {
    app.sounds.unlock();
  }, [app]);

  const call = app.calls.getCall(channelId);
  const caller = call ? app.users.get(String(call.initiatorId)) : undefined;
  const callerName = caller?.displayName ?? t("deletedUser");
  const channel = app.channels.get(channelId);
  const groupName = channel?.isGroupDM ? channel.name : null;

  const accept = () => {
    void navigate({ to: "/@me/$channelId", params: { channelId } });
    void app.calls.accept(channelId);
  };

  return (
    <Paper
      role="alert"
      surfaceRole="modal"
      variant="elevation"
      elevation={app.settings?.preferEmbossed ? 6 : 3}
      direction="column"
      spacing={3}
      p={3}
      borderRadius={12}
      width={CARD_WIDTH}
    >
      <Stack direction="row" alignItems="center" spacing={2.5} minWidth={0}>
        <UserAvatar user={caller} size={48} disableContextMenu />
        <Stack direction="column" minWidth={0}>
          <Typography
            level="body-md"
            fontWeight="bold"
            overflow="hidden"
            textOverflow="ellipsis"
            css={nameClipCss}
            whiteSpace="nowrap"
          >
            <UserDisplayName
              userId={caller?.id}
              nameStyle={resolveNameStyle(null, caller)}
            >
              {callerName}
            </UserDisplayName>
          </Typography>
          <Typography
            level="body-sm"
            textColor="secondary"
            overflow="hidden"
            textOverflow="ellipsis"
            whiteSpace="nowrap"
          >
            {groupName
              ? `${t("call.incoming")} · ${groupName}`
              : t("call.incoming")}
          </Typography>
        </Stack>
      </Stack>
      <Stack direction="row" spacing={2}>
        <Button
          color="danger"
          css={{ flex: 1 }}
          startDecorator={<PhoneSlashIcon weight="fill" />}
          onClick={() => void app.calls.decline(channelId)}
        >
          {t("call.decline")}
        </Button>
        <Button
          color="success"
          css={{ flex: 1 }}
          startDecorator={<PhoneIcon weight="fill" />}
          onClick={accept}
        >
          {t("call.accept")}
        </Button>
      </Stack>
    </Paper>
  );
});

export const IncomingCallCard = observer(() => {
  const app = useAppStore();
  const { theme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  const ringingChannelId = app.calls.getIncomingRingingChannelId();
  const channelId =
    ringingChannelId && String(app.channels.activeId) !== ringingChannelId
      ? ringingChannelId
      : null;

  return createPortal(
    <AnimatePresence>
      {channelId && (
        <motion.div
          key={channelId}
          initial={reducedMotion ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
          transition={{ duration: reducedMotion ? 0 : 0.16 }}
          css={{
            position: "fixed",
            top: CARD_TOP,
            right: CARD_RIGHT,
            zIndex: theme.zIndex.snackbar,
            WebkitAppRegion: "no-drag"
          }}
        >
          <IncomingCallContent channelId={channelId} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
});
