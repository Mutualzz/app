import { RoleName } from "@components/Role/RoleName";
import { observer } from "mobx-react-lite";
import { type ReactNode } from "react";
import { type Snowflake } from "@mutualzz/types";
import { type RenderElementProps } from "slate-react";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useAppStore } from "@hooks/useStores";
import { type ColorLike } from "@mutualzz/ui-core";
import { useTranslation } from "react-i18next";
import { LinkPill } from "./LinkPill";

interface Props {
  roleId: Snowflake;
  attributes?: RenderElementProps["attributes"];
  children?: ReactNode;
}

export const RoleMention = observer(
  ({ roleId, attributes, children }: Props) => {
    const { t } = useTranslation("chat");
    const app = useAppStore();

    const role = app.spaces.findRole(roleId);

    if (!role)
      return (
        <LinkPill
          attributes={attributes}
          content={
            <Typography lineHeight={1} textColor="secondary">
              @{t("mentions.unknownRole")}
            </Typography>
          }
        >
          {children}
        </LinkPill>
      );

    return (
      <Stack
        {...attributes}
        contentEditable={false}
        inline
        px={1.25}
        css={{
          background: `${role.color}22`,
          borderRadius: 4,
          userSelect: "none",
          "&:hover": {
            background: `${role.color}66`
          },
          overflow: "hidden",
          verticalAlign: 0
        }}
        alignItems="center"
      >
        {children}
        <Typography lineHeight={1} textColor={role.color as ColorLike}>
          <RoleName prefix="@" name={role.name} spaceId={role.spaceId} />
        </Typography>
      </Stack>
    );
  }
);
