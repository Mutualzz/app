import { observer } from "mobx-react-lite";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  type BridgeSummary,
  useBridgeListSync
} from "@hooks/useBridgeListSync";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-web";
import { useTranslation } from "react-i18next";
import { CaretDownIcon, CaretUpIcon, CubeIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { Tooltip } from "@components/Tooltip";
import type { Space } from "@stores/objects/Space";
import { SidebarNavRow } from "./SidebarNavRow";

const VISIBLE_BRIDGE_COUNT = 3;

export const SpaceBridgeRows = observer(({ space }: { space: Space }) => {
  const { t } = useTranslation("settings");
  const { t: tSpace } = useTranslation("space");
  const app = useAppStore();
  const navigate = useNavigate();
  const params = useParams({ strict: false });
  const [expanded, setExpanded] = useState(false);

  const bridgesQuery = useBridgeListSync();

  const bridges = (bridgesQuery.data ?? []).filter(
    (bridge) => bridge.spaceId === space.id
  );
  if (bridges.length === 0) return null;

  const hiddenCount = Math.max(0, bridges.length - VISIBLE_BRIDGE_COUNT);
  const shownBridges = expanded
    ? bridges
    : bridges.filter(
        (bridge, index) =>
          index < VISIBLE_BRIDGE_COUNT || params.bridgeId === bridge.id
      );

  const renderBridgeRow = (bridge: BridgeSummary) => {
    const active = params.bridgeId === bridge.id;
    const stored = app.bridgeChat.playersByBridge.get(bridge.id);
    const onlineCount =
      stored !== undefined ? stored.length : (bridge.onlineCount ?? 0);
    const unread =
      app.bridgeChat.unreadFor(bridge.id)?.unread ?? Boolean(bridge.unread);

    const statusLabel = !bridge.hubConnected
      ? t("minecraftBridge.hubDisconnected")
      : onlineCount === 0
        ? t("minecraftBridge.onlineNone")
        : t("minecraftBridge.onlineCount", { count: onlineCount });

    const tooltipLabel =
      bridge.role === "member"
        ? `${statusLabel} · ${t("minecraftBridge.roleMember")}`
        : statusLabel;

    return (
      <Tooltip key={bridge.id} content={tooltipLabel} placement="right">
        <div>
          <SidebarNavRow
            icon={<CubeIcon weight={active ? "fill" : "regular"} />}
            label={bridge.name}
            active={active}
            unread={unread}
            dimmed={!bridge.hubConnected}
            trailing={
              bridge.hubConnected &&
              onlineCount > 0 && (
                <Typography
                  level="label-xs"
                  textColor="muted"
                  css={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {onlineCount}
                </Typography>
              )
            }
            onClick={() =>
              navigate({
                to: "/spaces/$spaceId/bridges/$bridgeId",
                params: { spaceId: space.id, bridgeId: bridge.id }
              })
            }
          />
        </div>
      </Tooltip>
    );
  };

  return (
    <>
      {shownBridges.map(renderBridgeRow)}
      {hiddenCount > 0 && (
        <SidebarNavRow
          icon={
            expanded ? (
              <CaretUpIcon weight="bold" />
            ) : (
              <CaretDownIcon weight="bold" />
            )
          }
          label={
            expanded
              ? tSpace("sidebar.showFewerBridges")
              : tSpace("sidebar.showMoreBridges", { count: hiddenCount })
          }
          active={false}
          onClick={() => setExpanded((value) => !value)}
        />
      )}
    </>
  );
});
