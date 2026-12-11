import { MarkdownInputContext } from "@components/Markdown/MarkdownInput/MarkdownInput.context";
import { Paper } from "@components/Paper";
import { Button } from "@components/Button";
import { useAppStore } from "@hooks/useStores";
import {
  Box,
  ButtonGroup,
  Divider,
  InputColor,
  Popover,
  Portal,
  Stack,
  useTheme
} from "@mutualzz/ui-web";
import type { ColorLike } from "@mutualzz/ui-core";
import {
  DISPLAY_NAME_EFFECTS,
  type DisplayNameEffect,
  MARKDOWN_TEXT_ANIMATIONS,
  type MarkdownTextAnimation
} from "@mutualzz/types";
import {
  resolveMarkdownTextAnimation,
  resolveMarkdownTextEffect
} from "@mutualzz/client";
import {
  MARKDOWN_COLOR_PRESETS,
  resolveMarkdownTextColor
} from "@mutualzz/validators";
import { TextAnimation } from "@components/Markdown/components/TextAnimation";
import { TextEffect } from "@components/Markdown/components/TextEffect";
import { isBlockActive, toggleBlockquote } from "@utils/markdownUtils";
import { wrapSelectionWith } from "@utils/wrapSelectionWith";
import {
  getActiveTagValue,
  type MarkdownWrapTag,
  wrapSelectionWithTag
} from "@utils/wrapSelectionWithTag";
import {
  CodeIcon,
  EyeIcon,
  EyeSlashIcon,
  PaletteIcon,
  QuotesIcon,
  SparkleIcon,
  TextBIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
  WaveSineIcon
} from "@phosphor-icons/react";
import {
  type MouseEvent as ReactMouseEvent,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";
import { useTranslation } from "react-i18next";
import { Range } from "slate";
import { ReactEditor, useFocused, useSlate } from "slate-react";

const PRESET_ENTRIES = Object.entries(MARKDOWN_COLOR_PRESETS);

const COLOR_TAG: MarkdownWrapTag = {
  name: "color",
  resolve: resolveMarkdownTextColor
};

const EFFECT_TAG: MarkdownWrapTag = {
  name: "effect",
  resolve: resolveMarkdownTextEffect
};

const ANIM_TAG: MarkdownWrapTag = {
  name: "anim",
  resolve: resolveMarkdownTextAnimation
};

type ToolbarPicker = "color" | "effect" | "anim";

export const HoverToolbar = () => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();
  const app = useAppStore();
  const {
    activeFormats,
    enableHoverToolbar,
    labelFormatting,
    styleFormatting = true
  } = useContext(MarkdownInputContext);
  const ref = useRef<HTMLDivElement>(null);
  const lastRectRef = useRef<DOMRect | null>(null);
  const editor = useSlate();
  const inFocus = useFocused();

  const [visible, setVisible] = useState(false);
  const [openPicker, setOpenPicker] = useState<ToolbarPicker | null>(null);
  const [interacting, setInteracting] = useState(false);
  const [customColor, setCustomColor] = useState("#ed4245");

  const keepOpen = interacting || openPicker !== null;

  const activeColorValue = getActiveTagValue(editor, COLOR_TAG.name);
  const activeColor = activeColorValue
    ? resolveMarkdownTextColor(activeColorValue)
    : null;
  const activeEffectValue = getActiveTagValue(editor, EFFECT_TAG.name);
  const activeEffect = activeEffectValue
    ? resolveMarkdownTextEffect(activeEffectValue)
    : null;
  const activeAnimationValue = getActiveTagValue(editor, ANIM_TAG.name);
  const activeAnimation = activeAnimationValue
    ? resolveMarkdownTextAnimation(activeAnimationValue)
    : null;

  useEffect(() => {
    if (!enableHoverToolbar) return;
    const el = ref.current;
    if (!el) return;

    const { selection } = editor;
    const hasSelection =
      !!selection && !Range.isCollapsed(selection) && !!editor.selection;

    if ((!hasSelection || !inFocus) && !keepOpen) {
      setVisible(false);
      setOpenPicker(null);
      return;
    }

    let rect = lastRectRef.current;

    if (hasSelection) {
      try {
        const domRange = ReactEditor.toDOMRange(editor, selection);
        rect = domRange.getBoundingClientRect();
        lastRectRef.current = rect;
      } catch {
        const domSelection = window.getSelection();
        if (domSelection && domSelection.rangeCount > 0) {
          rect = domSelection.getRangeAt(0).getBoundingClientRect();
          lastRectRef.current = rect;
        }
      }
    }

    if (!rect) {
      if (!keepOpen) setVisible(false);
      return;
    }

    const top = rect.top + window.scrollY - el.offsetHeight - 16;
    const left =
      rect.left + window.scrollX + rect.width / 2 - el.offsetWidth / 2;

    el.style.top = `${top}px`;
    el.style.left = `${left}px`;

    setVisible(true);
  }, [
    editor,
    editor.selection,
    inFocus,
    enableHoverToolbar,
    keepOpen,
    openPicker
  ]);

  useEffect(() => {
    if (!inFocus && !keepOpen) {
      setVisible(false);
      setOpenPicker(null);
    }
  }, [inFocus, keepOpen]);

  useEffect(() => {
    if (!openPicker) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (ref.current?.contains(target)) return;

      const appRoot = document.getElementById("app");
      let node: Node | null = target;
      while (node && node !== document.body) {
        if (node.parentNode === document.body && node !== appRoot) {
          return;
        }
        node = node.parentNode;
      }

      setOpenPicker(null);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    return () =>
      document.removeEventListener("pointerdown", onPointerDown, true);
  }, [openPicker]);

  const textFormat = (
    e: ReactMouseEvent<HTMLButtonElement>,
    syntax: string
  ) => {
    e.preventDefault();
    wrapSelectionWith(editor, syntax, activeFormats);
  };

  const applyTag = (
    tag: MarkdownWrapTag,
    value: string,
    keepPopoverOpen = false
  ) => {
    wrapSelectionWithTag(editor, tag, value);
    if (!keepPopoverOpen) setOpenPicker(null);
    try {
      ReactEditor.focus(editor);
    } catch {
      return;
    }
  };

  const applyColor = (color: string, keepPopoverOpen = false) =>
    applyTag(COLOR_TAG, color, keepPopoverOpen);

  const applyEffect = (effect: DisplayNameEffect) =>
    applyTag(EFFECT_TAG, effect);

  const applyAnimation = (animation: MarkdownTextAnimation) =>
    applyTag(ANIM_TAG, animation);

  const togglePicker = (picker: ToolbarPicker) =>
    setOpenPicker((current) => (current === picker ? null : picker));

  return (
    <Portal>
      <Paper
        surfaceRole="toolbar"
        elevation={app.settings?.preferEmbossed ? 3 : 2}
        ref={ref}
        borderRadius={12}
        p={1}
        onMouseDown={(e) => e.preventDefault()}
        onPointerEnter={() => setInteracting(true)}
        onPointerLeave={() => setInteracting(false)}
        css={{
          position: "absolute",
          top: visible ? undefined : "-9999px",
          left: visible ? undefined : "-9999px",
          opacity: visible ? 1 : 0,
          transform: visible ? "scale(1)" : "scale(0.95)",
          transition: "opacity 150ms ease-out, transform 150ms ease-out",
          zIndex: theme.zIndex.tooltip,
          boxShadow: theme.shadows[5],
          pointerEvents: visible ? "auto" : "none"
        }}
      >
        <Stack direction="row" alignItems="center">
          <ButtonGroup spacing={1} variant="plain">
            <Button
              shape="rounded"
              title={t("markdown.bold")}
              color={activeFormats.includes("**") ? "success" : undefined}
              onClick={(e) => textFormat(e, "**")}
            >
              <TextBIcon weight="bold" />
            </Button>
            <Button
              title={t("markdown.italic")}
              shape="rounded"
              color={activeFormats.includes("*") ? "success" : undefined}
              onClick={(e) => textFormat(e, "*")}
            >
              <TextItalicIcon weight="bold" />
            </Button>
            <Button
              title={t("markdown.underline")}
              shape="rounded"
              color={activeFormats.includes("__") ? "success" : undefined}
              onClick={(e) => textFormat(e, "__")}
            >
              <TextUnderlineIcon weight="bold" />
            </Button>
            <Button
              title={t("markdown.strikethrough")}
              shape="rounded"
              color={activeFormats.includes("~~") ? "success" : undefined}
              onClick={(e) => textFormat(e, "~~")}
            >
              <TextStrikethroughIcon weight="bold" />
            </Button>
          </ButtonGroup>
          {(!labelFormatting || styleFormatting) && (
            <>
              <Divider
                orientation="vertical"
                lineColor="muted"
                css={{
                  opacity: 0.25,
                  marginInline: 4
                }}
              />
              <ButtonGroup spacing={1} variant="plain">
                {!labelFormatting && (
                  <>
                    <Button
                      title={t("markdown.blockquote")}
                      color={
                        isBlockActive(editor, "blockquote")
                          ? "success"
                          : undefined
                      }
                      shape="rounded"
                      onClick={() => toggleBlockquote(editor)}
                    >
                      <QuotesIcon weight="bold" />
                    </Button>
                    <Button
                      title={t("markdown.code")}
                      color={
                        activeFormats.includes("`") ? "success" : undefined
                      }
                      shape="rounded"
                      onClick={(e) => textFormat(e, "`")}
                    >
                      <CodeIcon weight="bold" />
                    </Button>
                    <Button
                      title={t("markdown.spoiler")}
                      color={
                        activeFormats.includes("||") ? "success" : undefined
                      }
                      shape="rounded"
                      onClick={(e) => textFormat(e, "||")}
                    >
                      {activeFormats.includes("||") ? (
                        <EyeSlashIcon weight="bold" />
                      ) : (
                        <EyeIcon weight="bold" />
                      )}
                    </Button>
                  </>
                )}
                {styleFormatting && (
                  <>
                    <Popover
                      isOpen={openPicker === "color"}
                      closeOnClickOutside={false}
                      closeOnInteract={false}
                      placement="top"
                      elevation={app.settings?.preferEmbossed ? 3 : 2}
                      p={2}
                      trigger={
                        <Button
                          title={t("markdown.color")}
                          shape="rounded"
                          color={
                            openPicker === "color" || activeColor
                              ? "success"
                              : undefined
                          }
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            togglePicker("color");
                          }}
                        >
                          <PaletteIcon weight="bold" />
                        </Button>
                      }
                    >
                      <Stack
                        spacing={2}
                        minWidth={200}
                        onMouseDown={(e) => e.preventDefault()}
                        onPointerEnter={() => setInteracting(true)}
                        onPointerLeave={() => setInteracting(false)}
                      >
                        <Stack direction="row" spacing={1} flexWrap="wrap">
                          {PRESET_ENTRIES.map(([name, hex]) => (
                            <Box
                              key={name}
                              width={24}
                              height={24}
                              borderRadius={6}
                              css={{
                                backgroundColor: hex,
                                cursor: "pointer",
                                border:
                                  activeColor &&
                                  resolveMarkdownTextColor(name) === activeColor
                                    ? `2px solid ${theme.typography.colors.primary}`
                                    : `1px solid ${theme.typography.colors.muted}44`
                              }}
                              title={name}
                              onClick={() => applyColor(name)}
                              onMouseDown={(e) => e.preventDefault()}
                            />
                          ))}
                        </Stack>
                        <InputColor
                          value={(activeColor ?? customColor) as ColorLike}
                          allowGradient={false}
                          allowAlpha={false}
                          onChange={(value) => {
                            const next = String(value);
                            setCustomColor(next);
                            applyColor(next, true);
                          }}
                        />
                      </Stack>
                    </Popover>
                    <Popover
                      isOpen={openPicker === "effect"}
                      closeOnClickOutside={false}
                      closeOnInteract={false}
                      placement="top"
                      elevation={app.settings?.preferEmbossed ? 3 : 2}
                      p={2}
                      trigger={
                        <Button
                          title={t("markdown.effect")}
                          shape="rounded"
                          color={
                            openPicker === "effect" || activeEffect
                              ? "success"
                              : undefined
                          }
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            togglePicker("effect");
                          }}
                        >
                          <SparkleIcon weight="bold" />
                        </Button>
                      }
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        flexWrap="wrap"
                        maxWidth={240}
                        onMouseDown={(event) => event.preventDefault()}
                        onPointerEnter={() => setInteracting(true)}
                        onPointerLeave={() => setInteracting(false)}
                      >
                        {DISPLAY_NAME_EFFECTS.map((effect) => (
                          <Button
                            key={effect}
                            variant="plain"
                            color={
                              activeEffect === effect ? "success" : undefined
                            }
                            shape="rounded"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => applyEffect(effect)}
                          >
                            <TextEffect effect={effect}>
                              {t(`markdown.effects.${effect}`)}
                            </TextEffect>
                          </Button>
                        ))}
                      </Stack>
                    </Popover>
                    <Popover
                      isOpen={openPicker === "anim"}
                      closeOnClickOutside={false}
                      closeOnInteract={false}
                      placement="top"
                      elevation={app.settings?.preferEmbossed ? 3 : 2}
                      p={2}
                      trigger={
                        <Button
                          title={t("markdown.animation")}
                          shape="rounded"
                          color={
                            openPicker === "anim" || activeAnimation
                              ? "success"
                              : undefined
                          }
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            togglePicker("anim");
                          }}
                        >
                          <WaveSineIcon weight="bold" />
                        </Button>
                      }
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        flexWrap="wrap"
                        maxWidth={240}
                        onMouseDown={(event) => event.preventDefault()}
                        onPointerEnter={() => setInteracting(true)}
                        onPointerLeave={() => setInteracting(false)}
                      >
                        {MARKDOWN_TEXT_ANIMATIONS.map((animation) => (
                          <Button
                            key={animation}
                            variant="plain"
                            color={
                              activeAnimation === animation
                                ? "success"
                                : undefined
                            }
                            shape="rounded"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => applyAnimation(animation)}
                          >
                            <TextAnimation animation={animation}>
                              {t(`markdown.animations.${animation}`)}
                            </TextAnimation>
                          </Button>
                        ))}
                      </Stack>
                    </Popover>
                  </>
                )}
              </ButtonGroup>
            </>
          )}
        </Stack>
      </Paper>
    </Portal>
  );
};
