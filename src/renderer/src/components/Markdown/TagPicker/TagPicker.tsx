import { TextAnimation } from "@components/Markdown/components/TextAnimation";
import { TextEffect } from "@components/Markdown/components/TextEffect";
import { useAppStore } from "@hooks/useStores";
import {
  DISPLAY_NAME_EFFECTS,
  MARKDOWN_TEXT_ANIMATIONS
} from "@mutualzz/types";
import { dynamicElevation } from "@mutualzz/ui-core";
import { Box, Paper, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { MARKDOWN_COLOR_PRESETS } from "@mutualzz/validators";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ReactEditor, useSlate } from "slate-react";
import {
  MARKDOWN_TAG_NAMES,
  type MarkdownTagName,
  type TagSuggestionQuery
} from "./TagPicker.helpers";

interface TagPickerItem {
  id: string;
  label: ReactNode;
  description?: string;
  pick: () => void;
}

interface Props {
  query: TagSuggestionQuery;
  onSelectName: (tagName: MarkdownTagName) => void;
  onSelectValue: (tagName: MarkdownTagName, value: string) => void;
  onClose: () => void;
}

const COLOR_PRESET_ENTRIES = Object.entries(MARKDOWN_COLOR_PRESETS);

export const TagPicker = observer(
  ({ query, onSelectName, onSelectValue, onClose }: Props) => {
    const { t } = useTranslation("common");
    const app = useAppStore();
    const editor = useSlate();
    const { theme } = useTheme();
    const ref = useRef<HTMLDivElement>(null);
    const [selected, setSelected] = useState(0);
    const [position, setPosition] = useState<{
      top?: number;
      bottom?: number;
      left: number;
      width: number;
    } | null>(null);

    const items = useMemo<TagPickerItem[]>(() => {
      if (query.stage === "name") {
        return MARKDOWN_TAG_NAMES.filter((tagName) =>
          tagName.startsWith(query.query)
        ).map((tagName) => ({
          id: tagName,
          label: `[${tagName}=`,
          description: t(`markdown.tagSuggestions.${tagName}Description`),
          pick: () => onSelectName(tagName)
        }));
      }

      if (query.tagName === "color") {
        return COLOR_PRESET_ENTRIES.filter(([name]) =>
          name.startsWith(query.query)
        ).map(([name, hex]) => ({
          id: name,
          label: (
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Box
                width={16}
                height={16}
                borderRadius={4}
                css={{
                  backgroundColor: hex,
                  border: `1px solid ${theme.typography.colors.muted}44`
                }}
              />
              <span>{name}</span>
            </Stack>
          ),
          pick: () => onSelectValue("color", name)
        }));
      }

      if (query.tagName === "anim") {
        return MARKDOWN_TEXT_ANIMATIONS.filter((animation) =>
          animation.startsWith(query.query)
        ).map((animation) => ({
          id: animation,
          label: (
            <TextAnimation animation={animation}>
              {t(`markdown.animations.${animation}`)}
            </TextAnimation>
          ),
          description: animation,
          pick: () => onSelectValue("anim", animation)
        }));
      }

      return DISPLAY_NAME_EFFECTS.filter((effect) =>
        effect.startsWith(query.query)
      ).map((effect) => ({
        id: effect,
        label: (
          <TextEffect effect={effect}>
            {t(`markdown.effects.${effect}`)}
          </TextEffect>
        ),
        description: effect,
        pick: () => onSelectValue("effect", effect)
      }));
    }, [query, t, theme, onSelectName, onSelectValue]);

    const title =
      query.stage === "name"
        ? t("markdown.tagSuggestions.tags")
        : query.tagName === "color"
          ? t("markdown.tagSuggestions.colors")
          : query.tagName === "anim"
            ? t("markdown.tagSuggestions.animations")
            : t("markdown.tagSuggestions.effects");

    useEffect(() => {
      const domSelection = window.getSelection();
      if (!domSelection || domSelection.rangeCount === 0) return;

      const caretRect = domSelection.getRangeAt(0).getBoundingClientRect();
      if (!caretRect.width && !caretRect.height) return;

      const editorRect = ReactEditor.toDOMNode(
        editor,
        editor
      ).getBoundingClientRect();

      const popupHeight = ref.current?.offsetHeight ?? 0;
      const spaceAbove = caretRect.top;
      const spaceBelow = window.innerHeight - caretRect.bottom;
      const gap = 20;

      const showAbove =
        spaceAbove >= popupHeight + gap || spaceAbove > spaceBelow;

      setPosition({
        ...(showAbove
          ? { bottom: window.innerHeight - caretRect.top + gap }
          : { top: caretRect.bottom + gap }),
        left: editorRect.left,
        width: editorRect.width
      });
    }, [editor, items]);

    useEffect(() => {
      setSelected(0);
    }, [query.stage, query.query]);

    useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
        if (items.length === 0) return;
        if (event.key === "ArrowDown") {
          event.preventDefault();
          event.stopImmediatePropagation();
          setSelected((current) => Math.min(current + 1, items.length - 1));
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          event.stopImmediatePropagation();
          setSelected((current) => Math.max(current - 1, 0));
        } else if (event.key === "Enter" || event.key === "Tab") {
          const item = items[selected];
          if (!item) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          item.pick();
        } else if (event.key === "Escape") {
          event.stopImmediatePropagation();
          onClose();
        }
      };

      window.addEventListener("keydown", onKeyDown, true);
      return () => window.removeEventListener("keydown", onKeyDown, true);
    }, [items, selected, onClose]);

    if (items.length === 0) return null;

    return (
      <Paper
        ref={ref}
        display="block"
        css={{
          position: "fixed",
          ...(position ?? { top: -9999, left: 0, width: 0 })
        }}
        borderRadius={8}
        zIndex={theme.zIndex.tooltip}
        py={2}
        px={2}
        elevation={app.settings?.preferEmbossed ? 3 : 1}
        variant="elevation"
      >
        <Typography
          textColor="secondary"
          fontFamily="monospace"
          level="body-xs"
          mb={2.5}
        >
          {title}
        </Typography>
        {items.map((item, index) => (
          <Paper
            key={item.id}
            onMouseDown={(event) => {
              event.preventDefault();
              item.pick();
            }}
            spacing={1.25}
            py={2}
            px={1.25}
            alignItems="center"
            borderRadius={8}
            elevation={selected === index ? 3 : 1}
            justifyContent="space-between"
            css={{
              cursor: "pointer",
              "&:hover": {
                background: dynamicElevation(theme.colors.surface, 5)
              }
            }}
            boxShadow="none !important"
          >
            <Typography level="body-sm" fontWeight={600}>
              {item.label}
            </Typography>
            {item.description && (
              <Typography level="body-xs" textColor="secondary">
                {item.description}
              </Typography>
            )}
          </Paper>
        ))}
      </Paper>
    );
  }
);
