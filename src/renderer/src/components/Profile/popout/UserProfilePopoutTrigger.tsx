import { UserProfilePopout } from "@components/Profile/popout/UserProfilePopout";
import type { AccountStore } from "@stores/Account.store";
import type { SpaceMember } from "@stores/objects/SpaceMember";
import type { User } from "@stores/objects/User";
import { Popover, type PopoverPlacement } from "@mutualzz/ui-web";
import type { CSSObject } from "@emotion/react";
import { observer } from "mobx-react-lite";
import type { PropsWithChildren } from "react";

interface Props extends PropsWithChildren {
  user?: User | AccountStore | null;
  member?: SpaceMember;
  disabled?: boolean;
  placement?: PopoverPlacement;
  triggerCss?: CSSObject;
  fullWidth?: boolean;
}

export const UserProfilePopoutTrigger = observer(
  ({
    user,
    member,
    disabled,
    placement = "bottom",
    triggerCss,
    fullWidth,
    children
  }: Props) => {
    if (disabled || !user) return <>{children}</>;

    return (
      <Popover
        trigger={children}
        triggerCss={triggerCss}
        placement={placement}
        fullWidth={fullWidth}
        closeOnClickOutside
        variant="plain"
        elevation={0}
        css={{
          padding: 0,
          background: "transparent",
          boxShadow: "none",
          overflow: "visible",
          whiteSpace: "normal"
        }}
      >
        <UserProfilePopout user={user} member={member} />
      </Popover>
    );
  }
);
