import { CosmeticHoverProvider } from "@components/Cosmetics/CosmeticMotion";
import type { CustomFontRowAction } from "@components/FontPicker/CustomFontRow";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";
import { useAppStore } from "@hooks/useStores";
import {
  CosmeticNameplate,
  nameplateRowCss
} from "@components/Cosmetics/CosmeticNameplate";
import type { APICosmeticSpec, CosmeticKind } from "@mutualzz/types";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { CheckIcon } from "@phosphor-icons/react";
import { useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { ProfileEffectThumbnail } from "./ProfileEffectThumbnail";
import { ProfileFrameThumbnail } from "./ProfileFrameThumbnail";

interface CosmeticRowProps {
  kind?: CosmeticKind;
  name: string;
  detail?: string;
  spec: APICosmeticSpec;
  selected: boolean;
  disabled?: boolean;
  actions?: CustomFontRowAction[];
  onSelect?: () => void;
}

export const CosmeticRow = observer(
  ({
    kind = "decoration",
    name,
    detail,
    spec,
    selected,
    disabled,
    actions = [],
    onSelect
  }: CosmeticRowProps) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const accountUser = app.account ? app.users.get(app.account.id) : null;
    const [hovered, setHovered] = useState(false);
    const isNameplate = kind === "nameplate";

    return (
      <CosmeticHoverProvider hovered={hovered}>
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          css={{
            ...(isNameplate && nameplateRowCss),
            position: "relative",
            display: "flex",
            alignItems: "center",
            width: "100%",
            minHeight: 56,
            border: `1px solid ${mixTransparent(typographyColorVar("primary"), 16)}`,
            borderRadius: 8,
            opacity: disabled ? 0.6 : 1,
            outline: selected
              ? `2px solid ${themeColorVar("primary")}`
              : "none",
            outlineOffset: 1,
            "&:hover": {
              borderColor:
                disabled || !onSelect ? undefined : themeColorVar("primary")
            },
            "&:hover .cosmetic-row-action, &:focus-within .cosmetic-row-action":
              {
                opacity: 1
              }
          }}
        >
          {isNameplate && (
            <CosmeticNameplate hovered={hovered} specOverride={spec} />
          )}
          <button
            type="button"
            aria-pressed={selected}
            disabled={disabled || !onSelect}
            onClick={onSelect}
            css={{
              appearance: "none",
              flex: 1,
              minWidth: 0,
              alignSelf: "stretch",
              display: "flex",
              alignItems: "center",
              gap: theme.spacing(1.5),
              padding: `0 ${theme.spacing(1.5)}`,
              border: "none",
              borderRadius: 8,
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: 600,
              textAlign: "left",
              cursor: disabled || !onSelect ? "default" : "pointer",
              background: "transparent",
              color: typographyColorVar("primary"),
              "&:focus-visible": {
                outline: `2px solid ${themeColorVar("primary")}`,
                outlineOffset: 2
              }
            }}
          >
            {kind === "profileEffect" ? (
              <ProfileEffectThumbnail spec={spec} width={48} height={40} />
            ) : kind === "profileFrame" ? (
              <ProfileFrameThumbnail spec={spec} width={48} height={40} />
            ) : (
              <UserAvatar
                user={accountUser}
                size={32}
                cosmeticOverrides={
                  isNameplate ? undefined : { decoration: spec }
                }
                disableContextMenu
              />
            )}
            <span
              css={{
                flex: 1,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                gap: theme.spacing(0.25)
              }}
            >
              <span
                css={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap"
                }}
              >
                {name}
              </span>
              {detail && (
                <span
                  css={{
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontSize: 12,
                    fontWeight: 400,
                    opacity: 0.7
                  }}
                >
                  {detail}
                </span>
              )}
            </span>
            {selected && !actions.length && (
              <CheckIcon size={14} weight="bold" css={{ flexShrink: 0 }} />
            )}
          </button>
          {actions.length > 0 && (
            <div
              css={{
                display: "flex",
                alignItems: "center",
                flexShrink: 0,
                paddingRight: theme.spacing(0.75)
              }}
            >
              {actions.map((action) => (
                <Tooltip
                  key={action.key}
                  content={action.label}
                  placement="top"
                >
                  <IconButton
                    size="sm"
                    variant="plain"
                    color={action.color}
                    aria-label={action.label}
                    disabled={action.disabled}
                    className={
                      action.alwaysVisible ? undefined : "cosmetic-row-action"
                    }
                    css={
                      action.alwaysVisible
                        ? undefined
                        : {
                            opacity: selected ? 1 : 0,
                            transition: "opacity 0.15s ease"
                          }
                    }
                    onClick={action.onClick}
                  >
                    {action.icon}
                  </IconButton>
                </Tooltip>
              ))}
            </div>
          )}
        </div>
      </CosmeticHoverProvider>
    );
  }
);
