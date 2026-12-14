import { CompactFontPicker } from "@components/Profile/editor/CompactFontPicker";
import { ProfileInspectorField } from "@components/Profile/editor/ProfileInspectorField";
import { Paper } from "@components/Paper";
import {
  getDisplayNameCss,
  ProfileDisplayName
} from "@components/Profile/shared/ProfileDisplayName";
import { useAppStore } from "@hooks/useStores";
import {
  type APIDisplayNameStyle,
  DISPLAY_NAME_EFFECTS,
  type DisplayNameEffect
} from "@mutualzz/types";
import type { ColorLike } from "@mutualzz/ui-core";
import { Input, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

const EFFECTS_WITH_COLOR: DisplayNameEffect[] = [
  "glow",
  "neon",
  "shadow",
  "outline"
];

interface EffectButtonProps {
  label: string;
  selected: boolean;
  previewStyle: APIDisplayNameStyle;
  onClick: () => void;
}

const EffectButton = ({
  label,
  selected,
  previewStyle,
  onClick
}: EffectButtonProps) => {
  const { theme } = useTheme();

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      css={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: theme.spacing(1),
        padding: `${theme.spacing(2)} ${theme.spacing(1)}`,
        borderRadius: 8,
        cursor: "pointer",
        background: "transparent",
        color: "inherit",
        border: `1px solid ${
          selected ? theme.colors.primary : theme.colors.neutral
        }`,
        outline: selected ? `1px solid ${theme.colors.primary}` : undefined
      }}
    >
      <span
        css={{
          display: "inline-block",
          fontSize: 18,
          fontWeight: 700,
          ...getDisplayNameCss(previewStyle, theme)
        }}
      >
        Aa
      </span>
      <Typography level="body-xs">{label}</Typography>
    </button>
  );
};

interface Props {
  value: APIDisplayNameStyle | null;
  onChange: (style: APIDisplayNameStyle | null) => void;
  showFont?: boolean;
  disabled?: boolean;
}

export const ProfileNameStylePanel = observer(
  ({ value, onChange, showFont = true, disabled = false }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();

    const update = (patch: Partial<APIDisplayNameStyle>) => {
      const next = { ...value, ...patch };
      onChange(Object.values(next).some(Boolean) ? next : null);
    };

    const effect = value?.effect ?? null;
    const showEffectColor = !!effect && EFFECTS_WITH_COLOR.includes(effect);

    return (
      <Stack
        direction="column"
        spacing={2}
        css={disabled ? { pointerEvents: "none", opacity: 0.6 } : undefined}
      >
        <Paper
          variant="soft"
          borderRadius={8}
          p={1.5}
          alignItems="center"
          justifyContent="center"
        >
          <Typography level="title-md">
            <ProfileDisplayName nameStyle={value} ownerUserId={app.account?.id}>
              {app.account?.displayName}
            </ProfileDisplayName>
          </Typography>
        </Paper>

        {showFont && (
          <CompactFontPicker
            label={t("profile.inspector.appearance.nameFont")}
            description={t("profile.inspector.appearance.nameFontDescription")}
            fontOwnerId={app.account?.id}
            value={value?.font ?? null}
            allowClear
            onChange={(font) => update({ font })}
          />
        )}

        <ProfileInspectorField
          label={t("profile.inspector.appearance.nameColor")}
          hint={t("profile.inspector.appearance.nameColorDescription")}
          onReset={value?.color ? () => update({ color: null }) : undefined}
        >
          <Input
            type="color"
            name="displayNameStyleColor"
            textColor="primary"
            size="sm"
            value={(value?.color as ColorLike) ?? "#ffffff"}
            allowGradient
            onChange={(color: ColorLike) => {
              if (typeof color !== "string" || !color) return;
              update({ color });
            }}
            fullWidth
          />
        </ProfileInspectorField>

        <ProfileInspectorField
          label={t("profile.inspector.appearance.nameEffect")}
          onReset={effect ? () => update({ effect: null }) : undefined}
        >
          <div
            css={(theme) => ({
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: theme.spacing(1)
            })}
          >
            <EffectButton
              label={t("profile.inspector.appearance.effects.none")}
              selected={!effect}
              previewStyle={{ ...value, effect: null }}
              onClick={() => update({ effect: null })}
            />
            {DISPLAY_NAME_EFFECTS.map((effectOption) => (
              <EffectButton
                key={effectOption}
                label={t(
                  `profile.inspector.appearance.effects.${effectOption}`
                )}
                selected={effect === effectOption}
                previewStyle={{ ...value, effect: effectOption }}
                onClick={() => update({ effect: effectOption })}
              />
            ))}
          </div>
        </ProfileInspectorField>

        {showEffectColor && (
          <ProfileInspectorField
            label={t("profile.inspector.appearance.effectColor")}
            hint={t("profile.inspector.appearance.effectColorDescription")}
            onReset={
              value?.effectColor
                ? () => update({ effectColor: null })
                : undefined
            }
          >
            <Input
              type="color"
              name="displayNameEffectColor"
              textColor="primary"
              size="sm"
              value={(value?.effectColor as ColorLike) ?? "#ffffff"}
              onChange={(effectColor: ColorLike) => {
                if (typeof effectColor !== "string" || !effectColor) return;
                update({ effectColor });
              }}
              fullWidth
            />
          </ProfileInspectorField>
        )}
      </Stack>
    );
  }
);
