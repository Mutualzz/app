import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useMenu } from "@contexts/ContextMenu.context";
import { useAppStore } from "@hooks/useStores";
import { type Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { LinkPill, type LinkPillSlateProps } from "./LinkPill";

interface Props extends LinkPillSlateProps {
  spaceId: Snowflake;
}

export const SpaceLink = observer(
  ({ spaceId, attributes, children }: Props) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();
    const navigate = useNavigate();
    const { openContextMenu } = useMenu();
    const space = app.spaces.get(spaceId);

    return (
      <LinkPill
        attributes={attributes}
        onOpen={
          space
            ? () => navigate({ to: "/spaces/$spaceId", params: { spaceId } })
            : undefined
        }
        onContextMenu={(event) => {
          if (space) openContextMenu(event, { type: "space", space });
        }}
        content={
          <>
            {space && (
              <SpaceIcon space={space} size={16} css={{ borderRadius: 4 }} />
            )}
            <Typography
              lineHeight={1}
              textColor={space ? undefined : "secondary"}
            >
              {space?.name ?? t("mentions.channelNoAccess")}
            </Typography>
          </>
        }
      >
        {children}
      </LinkPill>
    );
  }
);
