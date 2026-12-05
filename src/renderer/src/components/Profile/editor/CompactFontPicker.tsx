import { Button } from "@components/Button";
import { GoogleFontPicker } from "@components/FontPicker/GoogleFontPicker";
import { useCustomFontName } from "@components/FontPicker/useFonts";
import { ProfileInspectorField } from "@components/Profile/editor/ProfileInspectorField";
import { Box, Popover, Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const POPOVER_WIDTH = 360;

interface Props {
  label: string;
  description?: string;
  fontOwnerId?: string | null;
  value: string | null | undefined;
  allowClear?: boolean;
  onChange: (font: string | null) => void;
}

export const CompactFontPicker = observer(
  ({ label, description, fontOwnerId, value, allowClear, onChange }: Props) => {
    const { t } = useTranslation("settings");
    const [open, setOpen] = useState(false);
    const customFontName = useCustomFontName(value);

    const currentName = !value
      ? t("profile.inspector.fontDefault")
      : value.startsWith("font:")
        ? (customFontName ?? t("fonts.uploaded"))
        : value;

    return (
      <ProfileInspectorField
        label={label}
        hint={description}
        onReset={allowClear && value ? () => onChange(null) : undefined}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <Typography
            level="body-sm"
            css={{
              flex: 1,
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {currentName}
          </Typography>
          <Popover
            placement="right"
            align="start"
            isOpen={open}
            onOpenChange={setOpen}
            closeOnClickOutside
            surfaceRole="popout"
            elevation={8}
            p={2}
            width={POPOVER_WIDTH}
            trigger={
              <Button size="sm" color="neutral">
                {t("profile.inspector.change")}
              </Button>
            }
          >
            <Box
              css={{
                flex: 1,
                minWidth: 0,
                maxHeight: "min(560px, calc(100vh - 48px))",
                overflowY: "auto",
                overflowX: "hidden"
              }}
            >
              <GoogleFontPicker
                label={label}
                fontOwnerId={fontOwnerId ?? undefined}
                value={value ?? null}
                allowClear={allowClear}
                onChange={(font) => {
                  onChange(font ?? null);
                  setOpen(false);
                }}
              />
            </Box>
          </Popover>
        </Stack>
      </ProfileInspectorField>
    );
  }
);
