import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { ServerCard } from "./ServerCard";
import { type BridgeDetail, knownServerIdsOf } from "./types";

export const ServersSection = observer(
  ({
    spaceId,
    detail,
    onError
  }: {
    spaceId: string;
    detail: BridgeDetail;
    onError: (message: string | null) => void;
  }) => {
    const { t } = useTranslation("settings");
    const serverIds = knownServerIdsOf(detail);

    return (
      <Stack direction="column" spacing={1.5}>
        <Typography level="body-md" fontWeight="bold">
          {t("minecraftBridge.servers")}
        </Typography>
        {serverIds.length === 0 ? (
          <Typography level="body-sm" textColor="muted">
            {t("minecraftBridge.none")}
          </Typography>
        ) : (
          serverIds.map((serverId) => (
            <ServerCard
              key={serverId}
              spaceId={spaceId}
              detail={detail}
              serverId={serverId}
              onError={onError}
            />
          ))
        )}
      </Stack>
    );
  }
);
