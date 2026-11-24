import type { AvatarEditorMethod } from "@components/Avatar/avatarEditor.types";
import { IconButton } from "@components/IconButton";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  ClockCounterClockwiseIcon,
  ImagesIcon,
  PaintBrushIcon,
  UploadSimpleIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  method: AvatarEditorMethod;
  onMethodChange: (method: AvatarEditorMethod) => void;
}

export const AvatarEditorRail = observer(
  ({ method, onMethodChange }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const embossed = app.settings?.preferEmbossed;

    const items: {
      method: AvatarEditorMethod;
      label: string;
      hint: string;
      icon: ReactNode;
    }[] = [
      {
        method: "upload",
        label: t("profile.methodUpload"),
        hint: t("profile.methodUploadShort"),
        icon: <UploadSimpleIcon />
      },
      {
        method: "draw",
        label: t("profile.methodDraw"),
        hint: t("profile.methodDrawShort"),
        icon: <PaintBrushIcon />
      },
      {
        method: "avatars",
        label: t("profile.methodAvatars"),
        hint: t("profile.methodDefaultsShort"),
        icon: <ImagesIcon />
      },
      {
        method: "previous",
        label: t("profile.methodPrevious"),
        hint: t("profile.methodPreviousShort"),
        icon: <ClockCounterClockwiseIcon />
      }
    ];

    return (
      <Paper
        flexShrink={0}
        height="100%"
        direction="column"
        alignItems="center"
        spacing={1.25}
        px={0.5}
        py={1}
        borderRadius={12}
        variant="elevation"
        elevation={embossed ? 5 : 1}
      >
        {items.map((item) => {
          const active = method === item.method;

          return (
            <Tooltip key={item.method} content={item.hint} placement="right">
              <Stack
                direction="column"
                alignItems="center"
                spacing={0.25}
                onClick={() => onMethodChange(item.method)}
                css={{ cursor: "pointer", userSelect: "none" }}
              >
                <IconButton
                  size="md"
                  variant={active ? "soft" : "plain"}
                  color={active ? "primary" : undefined}
                  aria-pressed={active}
                  aria-label={item.label}
                >
                  {item.icon}
                </IconButton>
                <Typography
                  level="body-xs"
                  fontWeight={active ? 700 : 500}
                  textColor={active ? "primary" : "muted"}
                  css={{ fontSize: 11 }}
                >
                  {item.label}
                </Typography>
              </Stack>
            </Tooltip>
          );
        })}
      </Paper>
    );
  }
);
