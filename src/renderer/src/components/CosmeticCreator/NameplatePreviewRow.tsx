import {
  CosmeticNameplate,
  nameplateRowCss
} from "@components/Cosmetics/CosmeticNameplate";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import type { APICosmeticSpec } from "@mutualzz/types";
import { typographyColorVar } from "@mutualzz/ui-core";
import { useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";

interface NameplatePreviewRowProps {
  spec: APICosmeticSpec | null;
  width?: number | string;
  avatarSize?: number;
  children?: ReactNode;
}

export const NameplatePreviewRow = observer(
  ({
    spec,
    width = "100%",
    avatarSize = 32,
    children
  }: NameplatePreviewRowProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const [hovered, setHovered] = useState(false);
    const account = app.account;
    const accountUser = account ? app.users.get(account.id) : null;

    return (
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        css={{
          ...nameplateRowCss,
          display: "flex",
          alignItems: "center",
          gap: theme.spacing(1.5),
          width,
          minWidth: 0,
          padding: `${theme.spacing(0.75)} ${theme.spacing(1.25)}`,
          borderRadius: 8,
          color: typographyColorVar("primary")
        }}
      >
        <CosmeticNameplate hovered={hovered} specOverride={spec} />
        {children ?? (
          <>
            <UserAvatar
              user={accountUser}
              size={avatarSize}
              disableContextMenu
            />
            <span
              css={{
                flex: 1,
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                fontSize: 14,
                fontWeight: 600
              }}
            >
              {account?.displayName}
            </span>
          </>
        )}
      </div>
    );
  }
);
