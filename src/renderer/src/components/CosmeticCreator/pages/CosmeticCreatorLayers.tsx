import { jxlAccept } from "@utils/jxl";
import { frameCardRadius } from "@components/Cosmetics/CosmeticFrame";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import {
  restrictToParentElement,
  restrictToVerticalAxis
} from "@dnd-kit/modifiers";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { ProfileInspectorField } from "@components/Profile/editor/ProfileInspectorField";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { REST } from "@stores/REST.store";
import { toast } from "react-toastify";
import { type ReactNode, useRef, useState } from "react";
import { useCosmeticActions } from "../useCosmetics";
import { CosmeticUploadNote } from "../CosmeticUploadNote";
import { AddLayerMenu, LAYER_ICONS } from "../AddLayerMenu";
import type { CustomFontRowAction } from "@components/FontPicker/CustomFontRow";
import {
  CDNRoutes,
  COSMETIC_IMAGE_TYPES,
  COSMETIC_FRAME_MAX_CARD_RADIUS,
  COSMETIC_LAYER_TYPES_BY_KIND,
  type CosmeticKind,
  type HttpException,
  type CosmeticAnimation,
  type CosmeticImageLayer,
  type CosmeticAnimationType,
  type CosmeticFillLayer,
  type CosmeticGlowLayer,
  type CosmeticOrbitLayer,
  type CosmeticShimmerLayer,
  type CosmeticSparklesLayer,
  type CosmeticLayer,
  type CosmeticRingLayer,
  type CosmeticRingStyle
} from "@mutualzz/types";
import {
  type ColorLike,
  createColor,
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import {
  ButtonGroup,
  Input,
  Slider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  DotsSixVerticalIcon,
  PlusIcon,
  ShuffleIcon,
  TrashIcon,
  XIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import {
  ADDABLE_COSMETIC_LAYER_TYPES,
  type AddableCosmeticLayerType
} from "@stores/CosmeticCreator.store";
import { useTranslation } from "react-i18next";

const MAX_LAYERS = 8;

const layerIds = new WeakMap<CosmeticLayer, string>();
let nextLayerId = 0;

const getLayerId = (layer: CosmeticLayer) => {
  let layerId = layerIds.get(layer);
  if (!layerId) {
    layerId = `layer-${nextLayerId++}`;
    layerIds.set(layer, layerId);
  }
  return layerId;
};
const MAX_RING_STOPS = 8;
const DEFAULT_DURATION_MS = 4000;

type AnimationChoice = "none" | CosmeticAnimationType;

const nextAnimation = (
  choice: AnimationChoice,
  current: CosmeticAnimation | null | undefined
): CosmeticAnimation | null =>
  choice === "none"
    ? null
    : {
        type: choice,
        durationMs: current?.durationMs ?? DEFAULT_DURATION_MS
      };

const AnimationFields = ({
  animation,
  choices,
  onChange
}: {
  animation: CosmeticAnimation | null | undefined;
  choices: AnimationChoice[];
  onChange: (animation: CosmeticAnimation | null) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Stack direction="column" spacing={3}>
      <ProfileInspectorField label={t("cosmeticCreator.layers.animation")}>
        <ButtonGroup
          toggleable
          exclusive
          size="sm"
          color="neutral"
          value={animation?.type ?? "none"}
          onChange={(choice: AnimationChoice | null) => {
            if (choice) onChange(nextAnimation(choice, animation));
          }}
        >
          {choices.map((choice) => (
            <Button key={choice} value={choice}>
              {t(`cosmeticCreator.layers.animations.${choice}`)}
            </Button>
          ))}
        </ButtonGroup>
      </ProfileInspectorField>
      {animation && (
        <ProfileInspectorField label={t("cosmeticCreator.layers.duration")}>
          <Slider
            min={0.5}
            max={20}
            step={0.5}
            value={animation.durationMs / 1000}
            onChange={(_, value) =>
              onChange({
                ...animation,
                durationMs: Math.round((value as number) * 1000)
              })
            }
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${value}s`}
          />
        </ProfileInspectorField>
      )}
    </Stack>
  );
};

const NAMEPLATE_CONTRAST_TARGET = 4.5;

const lowestContrast = (textColor: ColorLike, stops: string[]) => {
  const text = createColor(textColor);
  return Math.min(
    ...stops.map((stop) => text.contrast(createColor(stop as ColorLike)))
  );
};

const ColorStopsField = ({
  stops,
  onChange
}: {
  stops: string[];
  onChange: (stops: string[]) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <ProfileInspectorField label={t("cosmeticCreator.layers.colors")}>
      <Stack direction="column" spacing={1.25}>
        {stops.map((stop, stopIndex) => (
          <Stack
            key={stopIndex}
            direction="row"
            alignItems="center"
            spacing={1}
          >
            <Input
              type="color"
              size="sm"
              fullWidth
              showRandom
              textColor="primary"
              value={stop}
              onChange={(color) =>
                onChange(
                  stops.map((current, index) =>
                    index === stopIndex ? String(color) : current
                  )
                )
              }
            />
            {stops.length > 1 && (
              <Tooltip content={t("cosmeticCreator.layers.removeColor")}>
                <IconButton
                  size="sm"
                  variant="plain"
                  aria-label={t("cosmeticCreator.layers.removeColor")}
                  onClick={() =>
                    onChange(stops.filter((_, index) => index !== stopIndex))
                  }
                >
                  <XIcon />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        ))}
        {stops.length < MAX_RING_STOPS && (
          <Button
            size="sm"
            color="neutral"
            startDecorator={<PlusIcon />}
            onClick={() => onChange([...stops, stops.at(-1) ?? "#ffffff"])}
          >
            {t("cosmeticCreator.layers.addColor")}
          </Button>
        )}
      </Stack>
    </ProfileInspectorField>
  );
};

const FillFields = ({
  layer,
  checkContrast,
  onChange
}: {
  layer: CosmeticFillLayer;
  checkContrast: boolean;
  onChange: (layer: CosmeticFillLayer) => void;
}) => {
  const { t } = useTranslation("settings");
  const { theme } = useTheme();
  const ratio = lowestContrast(theme.typography.colors.primary, layer.stops);

  return (
    <Stack direction="column" spacing={3}>
      <ColorStopsField
        stops={layer.stops}
        onChange={(stops) => onChange({ ...layer, stops })}
      />
      {layer.stops.length > 1 && (
        <ProfileInspectorField label={t("cosmeticCreator.layers.angle")}>
          <Slider
            min={0}
            max={360}
            step={5}
            value={layer.angle ?? 90}
            onChange={(_, value) =>
              onChange({ ...layer, angle: value as number })
            }
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${value}°`}
          />
        </ProfileInspectorField>
      )}
      <AnimationFields
        animation={layer.animation}
        choices={["none", "shift", "flow", "pulse"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
      {(layer.animation?.type === "shift" ||
        layer.animation?.type === "flow") &&
        layer.stops.length < 2 && (
          <Typography level="body-xs" textColor="muted">
            {t("cosmeticCreator.layers.shiftNeedsColors")}
          </Typography>
        )}
      {checkContrast && layer.animation && (
        <Typography level="body-xs" textColor="muted">
          {t("cosmeticCreator.layers.nameplateAnimationHint")}
        </Typography>
      )}
      {checkContrast && ratio < NAMEPLATE_CONTRAST_TARGET && (
        <Typography level="body-xs" variant="plain" color="warning">
          {t("cosmeticCreator.layers.lowContrast", {
            ratio: ratio.toFixed(1),
            target: NAMEPLATE_CONTRAST_TARGET
          })}
        </Typography>
      )}
    </Stack>
  );
};

const RingFields = ({
  layer,
  onChange
}: {
  layer: CosmeticRingLayer;
  onChange: (layer: CosmeticRingLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Stack direction="column" spacing={3}>
      <ColorStopsField
        stops={layer.stops}
        onChange={(stops) => onChange({ ...layer, stops })}
      />
      <ProfileInspectorField label={t("cosmeticCreator.layers.style")}>
        <ButtonGroup
          toggleable
          exclusive
          size="sm"
          color="neutral"
          value={layer.style ?? "smooth"}
          onChange={(style: CosmeticRingStyle | null) => {
            if (style) onChange({ ...layer, style });
          }}
        >
          <Button value="smooth">
            {t("cosmeticCreator.layers.styles.smooth")}
          </Button>
          <Button value="bands" disabled={layer.stops.length < 2}>
            {t("cosmeticCreator.layers.styles.bands")}
          </Button>
          <Button value="dashed">
            {t("cosmeticCreator.layers.styles.dashed")}
          </Button>
        </ButtonGroup>
      </ProfileInspectorField>
      {layer.style === "dashed" && (
        <ProfileInspectorField label={t("cosmeticCreator.layers.dashes")}>
          <Slider
            min={4}
            max={48}
            step={1}
            value={layer.dashes ?? 16}
            onChange={(_, value) =>
              onChange({ ...layer, dashes: value as number })
            }
            valueLabelDisplay="auto"
          />
        </ProfileInspectorField>
      )}
      <ProfileInspectorField label={t("cosmeticCreator.layers.thickness")}>
        <Slider
          min={1}
          max={30}
          step={1}
          value={Math.round(layer.thickness * 100)}
          onChange={(_, value) =>
            onChange({ ...layer, thickness: (value as number) / 100 })
          }
          valueLabelDisplay="auto"
          valueLabelFormat={(value) => `${value}%`}
        />
      </ProfileInspectorField>
      <ProfileInspectorField
        label={t("cosmeticCreator.layers.offset")}
        hint={t("cosmeticCreator.layers.offsetHint")}
      >
        <Slider
          min={-30}
          max={30}
          step={1}
          value={Math.round((layer.offset ?? 0) * 100)}
          onChange={(_, value) =>
            onChange({ ...layer, offset: (value as number) / 100 })
          }
          valueLabelDisplay="auto"
          valueLabelFormat={(value) => `${value}%`}
        />
      </ProfileInspectorField>
      <AnimationFields
        animation={layer.animation}
        choices={["none", "rotate", "pulse"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
      {layer.animation?.type === "rotate" && layer.stops.length < 2 && (
        <Typography level="body-xs" textColor="muted">
          {t("cosmeticCreator.layers.rotateNeedsColors")}
        </Typography>
      )}
    </Stack>
  );
};

const ImageFields = ({
  layer,
  kind,
  uploading,
  onReplace
}: {
  layer: CosmeticImageLayer;
  kind: CosmeticKind;
  uploading: boolean;
  onReplace: () => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Stack direction="column" spacing={1.5}>
      <img
        src={REST.makeCDNUrl(CDNRoutes.cosmeticAsset(layer.assetId))}
        alt=""
        draggable={false}
        css={{
          width: 96,
          height: 96,
          borderRadius: 8,
          border: `1px solid ${mixTransparent(typographyColorVar("primary"), 16)}`,
          objectFit: "contain"
        }}
      />
      <CosmeticUploadNote kind={kind} />
      <Button
        size="sm"
        color="neutral"
        loading={uploading}
        onClick={onReplace}
        css={{ alignSelf: "flex-start" }}
      >
        {t("cosmeticCreator.layers.replaceImage")}
      </Button>
    </Stack>
  );
};

const PercentSlider = ({
  label,
  value,
  min,
  max,
  onChange
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) => (
  <ProfileInspectorField label={label}>
    <Slider
      min={min}
      max={max}
      step={1}
      value={Math.round(value * 100)}
      onChange={(_, sliderValue) => onChange((sliderValue as number) / 100)}
      valueLabelDisplay="auto"
      valueLabelFormat={(sliderValue) => `${sliderValue}%`}
    />
  </ProfileInspectorField>
);

const ColorField = ({
  value,
  onChange
}: {
  value: string;
  onChange: (color: string) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <ProfileInspectorField label={t("cosmeticCreator.layers.color")}>
      <Input
        type="color"
        size="sm"
        fullWidth
        showRandom
        textColor="primary"
        value={value}
        onChange={(color) => onChange(String(color))}
      />
    </ProfileInspectorField>
  );
};

const CountSlider = ({
  value,
  min,
  max,
  onChange
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <ProfileInspectorField label={t("cosmeticCreator.layers.count")}>
      <Slider
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(_, sliderValue) => onChange(sliderValue as number)}
        valueLabelDisplay="auto"
      />
    </ProfileInspectorField>
  );
};

const SparklesFields = ({
  layer,
  onChange
}: {
  layer: CosmeticSparklesLayer;
  onChange: (layer: CosmeticSparklesLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Stack direction="column" spacing={3}>
      <ColorField
        value={layer.color}
        onChange={(color) => onChange({ ...layer, color })}
      />
      <CountSlider
        value={layer.count}
        min={1}
        max={24}
        onChange={(count) => onChange({ ...layer, count })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.sparkleSize")}
        value={layer.size}
        min={2}
        max={15}
        onChange={(size) => onChange({ ...layer, size })}
      />
      <Button
        size="sm"
        color="neutral"
        startDecorator={<ShuffleIcon />}
        css={{ alignSelf: "flex-start" }}
        onClick={() =>
          onChange({ ...layer, seed: Math.floor(Math.random() * 10000) })
        }
      >
        {t("cosmeticCreator.layers.shuffle")}
      </Button>
      <AnimationFields
        animation={layer.animation}
        choices={["none", "twinkle"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
    </Stack>
  );
};

const OrbitFields = ({
  layer,
  onChange
}: {
  layer: CosmeticOrbitLayer;
  onChange: (layer: CosmeticOrbitLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Stack direction="column" spacing={3}>
      <ColorField
        value={layer.color}
        onChange={(color) => onChange({ ...layer, color })}
      />
      <CountSlider
        value={layer.count}
        min={1}
        max={12}
        onChange={(count) => onChange({ ...layer, count })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.dotSize")}
        value={layer.size}
        min={2}
        max={12}
        onChange={(size) => onChange({ ...layer, size })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.offset")}
        value={layer.offset ?? 0}
        min={-30}
        max={30}
        onChange={(offset) => onChange({ ...layer, offset })}
      />
      <AnimationFields
        animation={layer.animation}
        choices={["none", "rotate", "pulse"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
    </Stack>
  );
};

const ShimmerFields = ({
  layer,
  onChange
}: {
  layer: CosmeticShimmerLayer;
  onChange: (layer: CosmeticShimmerLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Stack direction="column" spacing={3}>
      <ColorField
        value={layer.color}
        onChange={(color) => onChange({ ...layer, color })}
      />
      <PercentSlider
        label={t("cosmeticCreator.layers.bandWidth")}
        value={layer.width}
        min={5}
        max={50}
        onChange={(width) => onChange({ ...layer, width })}
      />
      <ProfileInspectorField label={t("cosmeticCreator.layers.angle")}>
        <Slider
          min={0}
          max={360}
          step={5}
          value={layer.angle ?? 20}
          onChange={(_, value) =>
            onChange({ ...layer, angle: value as number })
          }
          valueLabelDisplay="auto"
          valueLabelFormat={(value) => `${value}°`}
        />
      </ProfileInspectorField>
      <ProfileInspectorField label={t("cosmeticCreator.layers.duration")}>
        <Slider
          min={1}
          max={20}
          step={0.5}
          value={layer.durationMs / 1000}
          onChange={(_, value) =>
            onChange({
              ...layer,
              durationMs: Math.round((value as number) * 1000)
            })
          }
          valueLabelDisplay="auto"
          valueLabelFormat={(value) => `${value}s`}
        />
      </ProfileInspectorField>
      <Typography level="body-xs" textColor="muted">
        {t("cosmeticCreator.layers.shimmerHint")}
      </Typography>
    </Stack>
  );
};

const GlowFields = ({
  layer,
  onChange
}: {
  layer: CosmeticGlowLayer;
  onChange: (layer: CosmeticGlowLayer) => void;
}) => {
  const { t } = useTranslation("settings");

  return (
    <Stack direction="column" spacing={3}>
      <ProfileInspectorField label={t("cosmeticCreator.layers.color")}>
        <Input
          type="color"
          size="sm"
          fullWidth
          showRandom
          textColor="primary"
          value={layer.color}
          onChange={(color) => onChange({ ...layer, color: String(color) })}
        />
      </ProfileInspectorField>
      <ProfileInspectorField label={t("cosmeticCreator.layers.glowSize")}>
        <Slider
          min={0}
          max={50}
          step={1}
          value={Math.round(layer.blur * 100)}
          onChange={(_, value) =>
            onChange({ ...layer, blur: (value as number) / 100 })
          }
          valueLabelDisplay="auto"
          valueLabelFormat={(value) => `${value}%`}
        />
      </ProfileInspectorField>
      <AnimationFields
        animation={layer.animation}
        choices={["none", "pulse"]}
        onChange={(animation) => onChange({ ...layer, animation })}
      />
    </Stack>
  );
};

const LayerRow = ({
  id,
  icon,
  label,
  selected,
  dragLabel,
  actions,
  onSelect
}: {
  id: string;
  icon: ReactNode;
  label: string;
  selected: boolean;
  dragLabel: string;
  actions: CustomFontRowAction[];
  onSelect: () => void;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });
  const { theme } = useTheme();

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      css={{
        position: "relative",
        zIndex: isDragging ? 1 : undefined,
        display: "flex",
        alignItems: "center",
        height: 36,
        border: `1px solid ${mixTransparent(typographyColorVar("primary"), 16)}`,
        borderRadius: 6,
        opacity: isDragging ? 0.6 : 1,
        outline: selected ? `2px solid ${themeColorVar("primary")}` : "none",
        outlineOffset: 1,
        "&:hover": { borderColor: themeColorVar("primary") },
        "&:hover .layer-row-action, &:focus-within .layer-row-action": {
          opacity: 1
        }
      }}
    >
      <span
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={dragLabel}
        css={{
          display: "flex",
          alignItems: "center",
          alignSelf: "stretch",
          paddingLeft: theme.spacing(1),
          cursor: isDragging ? "grabbing" : "grab",
          opacity: 0.5,
          touchAction: "none"
        }}
      >
        <DotsSixVerticalIcon size={16} />
      </span>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        css={{
          appearance: "none",
          flex: 1,
          alignSelf: "stretch",
          padding: `0 ${theme.spacing(1)}`,
          border: "none",
          borderRadius: 6,
          fontFamily: "inherit",
          fontSize: 14,
          fontWeight: 600,
          textAlign: "left",
          cursor: "pointer",
          background: "transparent",
          color: typographyColorVar("primary"),
          "&:focus-visible": {
            outline: `2px solid ${themeColorVar("primary")}`,
            outlineOffset: 2
          }
        }}
      >
        <span
          css={{
            display: "inline-flex",
            alignItems: "center",
            gap: theme.spacing(1),
            "& > svg": { fontSize: 16, color: themeColorVar("primary") }
          }}
        >
          {icon}
          {label}
        </span>
      </button>
      <div
        css={{
          display: "flex",
          alignItems: "center",
          paddingRight: theme.spacing(0.5)
        }}
      >
        {actions.map((action) => (
          <Tooltip key={action.key} content={action.label} placement="top">
            <IconButton
              size="sm"
              variant="plain"
              color={action.color}
              aria-label={action.label}
              disabled={action.disabled}
              className="layer-row-action"
              css={{
                opacity: selected ? 1 : 0,
                transition: "opacity 0.15s ease"
              }}
              onClick={action.onClick}
            >
              {action.icon}
            </IconButton>
          </Tooltip>
        ))}
      </div>
    </div>
  );
};

export const CosmeticCreatorLayers = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const creator = app.cosmeticCreator;
  const { values, selectedLayerIndex, selectedLayer } = creator;
  const layers = values.spec.layers;
  const actions = useCosmeticActions();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const allowedTypes: readonly string[] =
    COSMETIC_LAYER_TYPES_BY_KIND[values.kind];
  const addableTypes = ADDABLE_COSMETIC_LAYER_TYPES.filter(
    (type): type is AddableCosmeticLayerType => allowedTypes.includes(type)
  );
  const canAddImage = allowedTypes.includes("image");

  const pickImage = (index: number | null) => {
    setReplaceIndex(index);
    fileInputRef.current?.click();
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const asset = await actions.uploadImage(values.kind, file);
      if (replaceIndex === null) creator.addImageLayer(asset.id);
      else
        creator.updateLayer(replaceIndex, { type: "image", assetId: asset.id });
    } catch (error) {
      toast.error(
        (error as HttpException).message || t("cosmeticCreator.actionFailed")
      );
    } finally {
      setUploading(false);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  );
  const sortableLayers = layers
    .map((layer, index) => ({ layer, index, id: getLayerId(layer) }))
    .reverse();

  const layerLabel = (layer: CosmeticLayer) =>
    t(`cosmeticCreator.layers.types.${layer.type}`);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const fromEntry = sortableLayers.find((entry) => entry.id === active.id);
    const toEntry = sortableLayers.find((entry) => entry.id === over.id);
    if (fromEntry && toEntry)
      creator.reorderLayer(fromEntry.index, toEntry.index);
  };

  return (
    <Stack direction="column" spacing={3}>
      <Stack direction="column" spacing={1.75}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
        >
          <Typography level="label-xs" textColor="muted">
            {t("cosmeticCreator.layers.usage", {
              count: layers.length,
              max: MAX_LAYERS
            })}
          </Typography>
          <AddLayerMenu
            kind={values.kind}
            types={addableTypes}
            canAddImage={canAddImage}
            disabled={layers.length >= MAX_LAYERS}
            uploading={uploading && replaceIndex === null}
            onAdd={creator.addLayer}
            onPickImage={() => pickImage(null)}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept={`${COSMETIC_IMAGE_TYPES.join(",")}${jxlAccept()}`}
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void uploadImage(file);
            }}
          />
        </Stack>
        {layers.length ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={sortableLayers.map((entry) => entry.id)}
              strategy={verticalListSortingStrategy}
            >
              <Stack direction="column" spacing={1.25}>
                {sortableLayers.map(({ layer, index, id }) => {
                  return (
                    <LayerRow
                      key={id}
                      id={id}
                      icon={LAYER_ICONS[layer.type]}
                      label={layerLabel(layer)}
                      dragLabel={t("cosmeticCreator.layers.drag")}
                      selected={selectedLayerIndex === index}
                      onSelect={() => creator.selectLayer(index)}
                      actions={[
                        {
                          key: "up",
                          label: t("cosmeticCreator.layers.moveUp"),
                          icon: <ArrowUpIcon />,
                          disabled: index >= layers.length - 1,
                          onClick: () => creator.moveLayer(index, 1)
                        },
                        {
                          key: "down",
                          label: t("cosmeticCreator.layers.moveDown"),
                          icon: <ArrowDownIcon />,
                          disabled: index <= 0,
                          onClick: () => creator.moveLayer(index, -1)
                        },
                        {
                          key: "remove",
                          label: t("cosmeticCreator.layers.remove"),
                          icon: <TrashIcon />,
                          color: "danger",
                          onClick: () => creator.removeLayer(index)
                        }
                      ]}
                    />
                  );
                })}
              </Stack>
            </SortableContext>
          </DndContext>
        ) : (
          <Typography level="body-sm" textColor="muted">
            {t("cosmeticCreator.layers.empty")}
          </Typography>
        )}
        <SpecError fieldErrors={creator.errors} />
      </Stack>

      {values.kind === "profileFrame" && (
        <ProfileInspectorField label={t("cosmeticCreator.layers.cardRadius")}>
          <Slider
            min={0}
            max={COSMETIC_FRAME_MAX_CARD_RADIUS}
            step={1}
            value={frameCardRadius(values.spec)}
            onChange={(_, sliderValue) =>
              creator.setCardRadius(sliderValue as number)
            }
            valueLabelDisplay="auto"
          />
        </ProfileInspectorField>
      )}

      {selectedLayer && selectedLayerIndex !== null ? (
        <Stack
          direction="column"
          spacing={3}
          pt={3}
          css={{
            borderTop: `1px solid ${mixTransparent(typographyColorVar("primary"), 12)}`
          }}
        >
          {selectedLayer.type === "ring" && (
            <RingFields
              layer={selectedLayer}
              onChange={(layer) =>
                creator.updateLayer(selectedLayerIndex, layer)
              }
            />
          )}
          {selectedLayer.type === "fill" && (
            <FillFields
              layer={selectedLayer}
              checkContrast={values.kind === "nameplate"}
              onChange={(layer) =>
                creator.updateLayer(selectedLayerIndex, layer)
              }
            />
          )}
          {selectedLayer.type === "image" && (
            <ImageFields
              layer={selectedLayer}
              kind={values.kind}
              uploading={uploading && replaceIndex === selectedLayerIndex}
              onReplace={() => pickImage(selectedLayerIndex)}
            />
          )}
          {selectedLayer.type === "sparkles" && (
            <SparklesFields
              layer={selectedLayer}
              onChange={(layer) =>
                creator.updateLayer(selectedLayerIndex, layer)
              }
            />
          )}
          {selectedLayer.type === "orbit" && (
            <OrbitFields
              layer={selectedLayer}
              onChange={(layer) =>
                creator.updateLayer(selectedLayerIndex, layer)
              }
            />
          )}
          {selectedLayer.type === "shimmer" && (
            <ShimmerFields
              layer={selectedLayer}
              onChange={(layer) =>
                creator.updateLayer(selectedLayerIndex, layer)
              }
            />
          )}
          {selectedLayer.type === "glow" && (
            <GlowFields
              layer={selectedLayer}
              onChange={(layer) =>
                creator.updateLayer(selectedLayerIndex, layer)
              }
            />
          )}
        </Stack>
      ) : (
        layers.length > 0 && (
          <Typography level="body-sm" textColor="muted">
            {t("cosmeticCreator.layers.selectLayer")}
          </Typography>
        )
      )}
    </Stack>
  );
});

const SpecError = ({
  fieldErrors
}: {
  fieldErrors: Record<string, string>;
}) => {
  const message = Object.entries(fieldErrors).find(([path]) =>
    path.startsWith("spec")
  )?.[1];

  return message ? (
    <Typography level="body-xs" variant="plain" color="danger">
      {message}
    </Typography>
  ) : null;
};
