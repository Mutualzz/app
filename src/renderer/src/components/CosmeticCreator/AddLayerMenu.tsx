import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import type { CosmeticKind, CosmeticLayerType } from "@mutualzz/types";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { Popover, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  CaretLeftIcon,
  CircleDashedIcon,
  GradientIcon,
  ImageIcon,
  PlanetIcon,
  PlusIcon,
  ShootingStarIcon,
  SparkleIcon,
  SunIcon
} from "@phosphor-icons/react";
import type { AddableCosmeticLayerType } from "@stores/CosmeticCreator.store";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { CosmeticUploadNote } from "./CosmeticUploadNote";

export const LAYER_ICONS: Record<CosmeticLayerType, ReactNode> = {
  ring: <CircleDashedIcon />,
  glow: <SunIcon />,
  fill: <GradientIcon />,
  image: <ImageIcon />,
  sparkles: <SparkleIcon />,
  orbit: <PlanetIcon />,
  shimmer: <ShootingStarIcon />
};

interface AddLayerMenuProps {
  kind: CosmeticKind;
  types: AddableCosmeticLayerType[];
  canAddImage: boolean;
  disabled: boolean;
  uploading: boolean;
  onAdd: (type: AddableCosmeticLayerType) => void;
  onPickImage: () => void;
}

const MenuRow = ({
  type,
  onClick
}: {
  type: CosmeticLayerType;
  onClick: () => void;
}) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();

  return (
    <button
      type="button"
      onClick={onClick}
      css={{
        appearance: "none",
        display: "flex",
        alignItems: "center",
        gap: theme.spacing(1.25),
        width: "100%",
        padding: `${theme.spacing(1)} ${theme.spacing(1.25)}`,
        border: "none",
        borderRadius: 6,
        background: "transparent",
        color: typographyColorVar("primary"),
        fontFamily: "inherit",
        textAlign: "left",
        cursor: "pointer",
        "&:hover, &:focus-visible": {
          background: mixTransparent(typographyColorVar("primary"), 8),
          outline: "none"
        },
        "& > svg": {
          flexShrink: 0,
          fontSize: 16,
          color: themeColorVar("primary")
        }
      }}
    >
      {LAYER_ICONS[type]}
      <Stack direction="column" spacing={0.25} minWidth={0}>
        <Typography level="label-sm" fontWeight={600}>
          {t(`cosmeticCreator.layers.types.${type}`)}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {t(`cosmeticCreator.layers.hints.${type}`)}
        </Typography>
      </Stack>
    </button>
  );
};

export const AddLayerMenu = observer(
  ({
    kind,
    types,
    canAddImage,
    disabled,
    uploading,
    onAdd,
    onPickImage
  }: AddLayerMenuProps) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const app = useAppStore();
    const [open, setOpen] = useState(false);
    const [showingImageStep, setShowingImageStep] = useState(false);

    const changeOpen = (nextOpen: boolean) => {
      setOpen(nextOpen);
      if (!nextOpen) setShowingImageStep(false);
    };

    return (
      <Popover
        isOpen={open}
        onOpenChange={changeOpen}
        closeOnInteract={false}
        placement="bottom"
        align="start"
        elevation={app.settings?.preferEmbossed ? 5 : 2}
        p={0.75}
        css={{ width: "max-content", maxWidth: "16rem" }}
        trigger={
          <Button
            size="sm"
            color="primary"
            startDecorator={<PlusIcon />}
            disabled={disabled}
            loading={uploading}
          >
            {t("cosmeticCreator.layers.add")}
          </Button>
        }
      >
        {showingImageStep ? (
          <Stack direction="column" spacing={1.25} p={0.5}>
            <CosmeticUploadNote kind={kind} />
            <Stack direction="row" justifyContent="space-between">
              <Button
                size="sm"
                variant="plain"
                color="neutral"
                startDecorator={<CaretLeftIcon />}
                onClick={() => setShowingImageStep(false)}
              >
                {tCommon("back")}
              </Button>
              <Button
                size="sm"
                color="primary"
                onClick={() => {
                  changeOpen(false);
                  onPickImage();
                }}
              >
                {t("cosmeticCreator.layers.chooseImage")}
              </Button>
            </Stack>
          </Stack>
        ) : (
          <Stack direction="column" spacing={0.5}>
            {types.map((type) => (
              <MenuRow
                key={type}
                type={type}
                onClick={() => {
                  changeOpen(false);
                  onAdd(type);
                }}
              />
            ))}
            {canAddImage && (
              <MenuRow type="image" onClick={() => setShowingImageStep(true)} />
            )}
            {types.length === 0 && !canAddImage && (
              <Typography level="body-sm" textColor="muted" p={1}>
                {t("cosmeticCreator.layers.empty")}
              </Typography>
            )}
          </Stack>
        )}
      </Popover>
    );
  }
);
