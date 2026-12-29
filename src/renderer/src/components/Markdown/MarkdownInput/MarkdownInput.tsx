import { findMarkdownEscapes } from "@mutualzz/validators";
import { resolveResponsiveMerge } from "@mutualzz/ui-core";
import { Typography, useTheme } from "@mutualzz/ui-web";
import { markdownToSlate } from "@utils/markdownToSlate";
import { getActiveFormats } from "@utils/markdownUtils";
import { slateToMarkdown } from "@utils/slateToMarkdown";
import { wrapSelectionWith } from "@utils/wrapSelectionWith";
import type React from "react";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from "react";
import {
  createEditor,
  type Descendant,
  type Editor as SlateEditor,
  Element as SlateElement,
  Node,
  Range,
  Text
} from "slate";
import { withHistory } from "slate-history";
import {
  Editable,
  ReactEditor,
  type RenderElementProps,
  type RenderLeafProps,
  Slate,
  withReact
} from "slate-react";
import { HoverToolbar } from "../HoverToolbar/HoverToolbar";
import { Element } from "./Element";
import {
  getCodeBlockRanges,
  getInputCodeBlocks,
  isLineInsideCodeBlock
} from "./codeBlockDecorations";
import { loadCodeLanguage } from "@utils/loadHighlighter";
import { parseSpanningFormatRanges } from "./spanningFormatRanges";
import { Leaf } from "./Leaf";
import { MarkdownInputContext } from "./MarkdownInput.context";
import {
  parseHeadingMarkerRanges,
  parseSmallTextRanges,
  parseEscapeMarkerRanges,
  parseMarkdownToRanges,
  parseColorRanges,
  parseSpoilerRanges,
  resolveMarkdownStyles,
  parseEffectRanges,
  parseAnimRanges
} from "./MarkdownInput.helpers";
import type { MarkdownInputProps } from "./MarkdownInput.types";
import { withEmojis } from "./plugins/withEmojis";
import { withSyntax } from "./plugins/withSyntax";
import { EmojiToolbar } from "@components/Expression/EmojiToolbar";
import { useHotkeys } from "@tanstack/react-hotkeys";
import {
  insertMention,
  insertTextPill,
  withMentions
} from "@components/Markdown/MarkdownInput/plugins/withMentions";
import { MentionPicker } from "@components/MentionPicker";
import { ExpressionPickerTrigger } from "@components/Expression/ExpressionPickerTrigger";
import { useAppStore } from "@hooks/useStores";
import { ChannelPicker } from "@components/Markdown/ChannelPicker/ChannelPicker";
import {
  type ChannelSuggestionQuery,
  getChannelSuggestionQuery,
  isSameChannelQuery
} from "@components/Markdown/ChannelPicker/ChannelPicker.helpers";
import { TagPicker } from "@components/Markdown/TagPicker/TagPicker";
import {
  getTagSuggestionQuery,
  isSameTagQuery,
  type MarkdownTagName,
  type TagSuggestionQuery
} from "@components/Markdown/TagPicker/TagPicker.helpers";

interface MentionQueryKey {
  path: string;
  start: number;
  search: string;
}

export interface MarkdownInputHandle {
  focus: (opts?: { at?: "start" | "end" | "selectAll" }) => void;
  setMarkdown: (value: string, options?: { focus?: boolean }) => void;
  editor: SlateEditor;
  sendMessage: () => void;
}

const MarkdownInput = forwardRef<MarkdownInputHandle, MarkdownInputProps>(
  (
    {
      color = "neutral",
      textColor = "inherit",
      variant = "outlined",
      disabled = false,

      autoFocus = false,
      emoticons: emoticonsProp,
      hoverToolbar = true,
      emojiPicker = true,
      gifPicker = true,
      stickerPicker = true,
      gifTab = gifPicker,
      stickerTab = stickerPicker,
      timestampPicker = true,
      mentions = true,
      singleLine = false,
      labelFormatting = false,
      styleFormatting = true,

      onChange,
      onKeyDown: onKeyDownProp,
      onPasteFiles,
      onSendMessage,
      onSelectSticker,
      placeholder,
      value,
      maxLength,
      minHeight,
      maxHeight,
      startContent,
      endContent
    },
    ref
  ) => {
    const app = useAppStore();
    const emoticons = emoticonsProp ?? app.settings?.convertEmoticons ?? true;

    const { theme } = useTheme();
    const codeThemeType = theme.type === "light" ? "light" : "dark";
    const [codeHighlightVersion, setCodeHighlightVersion] = useState(0);
    const requestedCodeLanguagesRef = useRef(new Set<string>());
    const inputRef = useRef<HTMLInputElement | null>(null);

    const [editorValue, setEditorValue] = useState(
      markdownToSlate(value ?? "")
    );

    const editor = useMemo(
      () =>
        withSyntax(
          withEmojis(withMentions(withHistory(withReact(createEditor()))))
        ),
      []
    );

    const formats = getActiveFormats(editor, editor.selection);

    const [mentionSearch, setMentionSearch] = useState<string | null>(null);
    const [mentionAnchor, setMentionAnchor] = useState<DOMRect | null>(null);
    const [tagQuery, setTagQuery] = useState<TagSuggestionQuery | null>(null);
    const dismissedTagQueryRef = useRef<TagSuggestionQuery | null>(null);
    const [channelQuery, setChannelQuery] =
      useState<ChannelSuggestionQuery | null>(null);
    const dismissedChannelQueryRef = useRef<ChannelSuggestionQuery | null>(
      null
    );
    const openMentionRef = useRef<MentionQueryKey | null>(null);
    const dismissedMentionRef = useRef<MentionQueryKey | null>(null);

    const setMarkdown = useCallback(
      (markdown: string, options?: { focus?: boolean }) => {
        const nextValue = markdownToSlate(markdown);
        const currentValue = slateToMarkdown(editor.children);

        if (currentValue !== markdown) {
          editor.children = nextValue;
          editor.selection = null;
          setEditorValue(nextValue);
          editor.onChange();
        }

        if (options?.focus && !disabled) {
          requestAnimationFrame(() => {
            ReactEditor.focus(editor);
            editor.select(editor.end([]));
          });
        }
      },
      [editor, disabled]
    );

    useEffect(() => {
      if (disabled) ReactEditor.blur(editor);
    }, [disabled, editor]);

    useImperativeHandle(ref, () => ({
      focus: (opts) => {
        if (disabled) return;

        const at = opts?.at ?? "end";
        ReactEditor.focus(editor);

        if (at === "selectAll") {
          const [, firstPath] = Node.first(editor, []);
          const [, lastPath] = Node.last(editor, []);
          editor.select({
            anchor: editor.start(firstPath),
            focus: editor.end(lastPath)
          });
          return;
        }

        const point = at === "start" ? editor.start([]) : editor.end([]);

        editor.select(point);
      },
      setMarkdown,
      editor,
      sendMessage: () => onSendMessage?.()
    }));

    useEffect(() => {
      editor.enableEmoticons = emoticons;
    }, [editor, emoticons]);

    useEffect(() => {
      setMarkdown(value ?? "");
    }, [setMarkdown, value]);

    const renderElement = useCallback(
      (props: RenderElementProps) => <Element {...props} />,
      []
    );

    const renderLeaf = useCallback(
      (props: RenderLeafProps) => <Leaf {...props} />,
      []
    );

    const decorate = useCallback(
      ([node, path]: [Node, number[]]): Range[] => {
        if (path.length === 0) {
          return [
            ...parseSpanningFormatRanges(editor.children),
            ...getCodeBlockRanges(
              editor.children,
              codeThemeType,
              (language) => {
                if (requestedCodeLanguagesRef.current.has(language)) return;
                requestedCodeLanguagesRef.current.add(language);
                void loadCodeLanguage(language).then(() =>
                  setCodeHighlightVersion((version) => version + 1)
                );
              }
            )
          ];
        }

        if (
          Text.isText(node) &&
          getInputCodeBlocks(editor.children).lineKinds.has(path[0])
        ) {
          return [];
        }

        if (Text.isText(node)) {
          return [
            ...parseHeadingMarkerRanges(editor.children, node.text, path),
            ...parseEscapeMarkerRanges(node.text, path),
            ...parseMarkdownToRanges(node.text, path),
            ...parseColorRanges(node.text, path),
            ...parseEffectRanges(node.text, path),
            ...parseAnimRanges(node.text, path)
          ];
        }

        const smallTextRanges = getInputCodeBlocks(
          editor.children
        ).lineKinds.has(path[0])
          ? []
          : parseSmallTextRanges(editor, node, path);

        return [...parseSpoilerRanges([node, path]), ...smallTextRanges];
        // eslint-disable-next-line react-hooks/exhaustive-deps
      },
      [editor, codeThemeType, codeHighlightVersion]
    );

    const handleShiftEnter = (e: KeyboardEvent) => {
      const { selection } = editor;

      if (selection && Range.isCollapsed(selection)) {
        if (!e.defaultPrevented) e.preventDefault();
        editor.splitNodes({ always: true });
      }
    };

    useHotkeys([
      {
        hotkey: "Mod+A",
        callback: () => {
          const [, firstPath] = Node.first(editor, []);
          const [, lastPath] = Node.last(editor, []);
          editor.select({
            anchor: editor.start(firstPath),
            focus: editor.end(lastPath)
          });
        },
        options: {
          preventDefault: true,
          target: inputRef
        }
      },
      {
        hotkey: "Mod+B",
        callback: () => {
          wrapSelectionWith(editor, "**", formats);
        },
        options: { preventDefault: true, target: inputRef }
      },
      {
        hotkey: "Mod+I",
        callback: () => {
          wrapSelectionWith(editor, "*", formats);
        },
        options: {
          preventDefault: true,
          target: inputRef
        }
      },
      {
        hotkey: "Mod+U",
        callback: () => {
          wrapSelectionWith(editor, "__", formats);
        },
        options: {
          preventDefault: true,
          target: inputRef
        }
      },
      {
        hotkey: "Mod+S",
        callback: () => {
          wrapSelectionWith(editor, "~~", formats);
        },
        options: {
          preventDefault: true,
          target: inputRef
        }
      },
      {
        hotkey: "Backspace",
        callback: (e) => {
          const { selection } = editor;

          if (selection && Range.isExpanded(selection)) {
            const blockEntry = editor.above({
              match: (n) => SlateElement.isElement(n) && editor.isBlock(n)
            });

            if (blockEntry) {
              const [blockNode, blockPath] = blockEntry;

              if (
                SlateElement.isElement(blockNode) &&
                (blockNode.type === "heading" ||
                  blockNode.type === "blockquote")
              ) {
                e.preventDefault();
                editor.delete();
                editor.setNodes({ type: "line" }, { at: blockPath });
                return;
              }
            }
          }
        }
      },
      {
        hotkey: "Shift+Enter",
        callback: (e) => {
          if (singleLine) {
            e.preventDefault();
            return;
          }
          handleShiftEnter(e);
        }
      },
      {
        hotkey: "ArrowLeft",
        callback: (e) => {
          const { selection } = editor;

          if (selection && Range.isCollapsed(selection)) {
            e.preventDefault();
            editor.move({
              unit: "offset",
              reverse: true
            });

            if (editor.selection && editor.void({ at: editor.selection })) {
              editor.move({
                unit: "offset",
                reverse: true
              });
            }
          }
        }
      },
      {
        hotkey: "ArrowRight",
        callback: (e) => {
          const { selection } = editor;

          if (selection && Range.isCollapsed(selection)) {
            e.preventDefault();
            editor.move({
              unit: "offset",
              reverse: false
            });

            if (editor.selection && editor.void({ at: editor.selection })) {
              editor.move({
                unit: "offset",
                reverse: false
              });
            }
          }
        }
      }
    ]);

    const onKeyDown = useCallback(
      (e: React.KeyboardEvent) => {
        if (singleLine && e.key === "Enter") {
          e.preventDefault();
          onSendMessage?.();
          onKeyDownProp?.(e, editor);
          return;
        }

        if (
          e.key === "Enter" &&
          !e.shiftKey &&
          editor.selection &&
          Range.isCollapsed(editor.selection) &&
          isLineInsideCodeBlock(
            editor.children,
            editor.selection.anchor.path[0]
          )
        ) {
          e.preventDefault();
          editor.splitNodes({ always: true });
          return;
        }

        onKeyDownProp?.(e, editor);
      },
      [editor, onKeyDownProp, singleLine, onSendMessage]
    );

    const onPaste = useCallback(
      (e: React.ClipboardEvent) => {
        if (!onPasteFiles) return;

        let files = Array.from(e.clipboardData.files ?? []);
        if (files.length === 0) {
          files = Array.from(e.clipboardData.items ?? [])
            .filter((item) => item.kind === "file")
            .map((item) => item.getAsFile())
            .filter((file): file is File => file != null);
        }

        if (files.length === 0) return;

        e.preventDefault();
        onPasteFiles(files);
      },
      [onPasteFiles]
    );

    const findTagQuery = useCallback((): TagSuggestionQuery | null => {
      const { selection } = editor;
      if (!selection || !Range.isCollapsed(selection)) return null;
      if (isLineInsideCodeBlock(editor.children, selection.anchor.path[0])) {
        return null;
      }

      const [node] = editor.node(selection.anchor.path);
      if (!Text.isText(node)) return null;

      return getTagSuggestionQuery(node.text, selection.anchor.offset);
    }, [editor]);

    const findChannelQuery = useCallback((): ChannelSuggestionQuery | null => {
      const { selection } = editor;
      if (!selection || !Range.isCollapsed(selection)) return null;

      const { path, offset } = selection.anchor;
      if (isLineInsideCodeBlock(editor.children, path[0])) return null;

      const [node] = editor.node(path);
      if (!Text.isText(node)) return null;

      return getChannelSuggestionQuery(node.text, path, offset);
    }, [editor]);

    const selectChannel = useCallback(
      (channelId: string) => {
        const { selection } = editor;
        if (!channelQuery || !selection) return;

        editor.select({
          anchor: {
            path: selection.anchor.path,
            offset: channelQuery.start
          },
          focus: selection.anchor
        });
        editor.delete();
        insertTextPill(editor, { type: "channelLink", id: channelId });
        setChannelQuery(null);
      },
      [editor, channelQuery]
    );

    const closeChannelPicker = useCallback(() => {
      dismissedChannelQueryRef.current = channelQuery;
      setChannelQuery(null);
    }, [channelQuery]);

    const replaceTagQuery = useCallback(
      (query: TagSuggestionQuery, replacement: string) => {
        const { selection } = editor;
        if (!selection) return false;

        editor.select({
          anchor: { path: selection.anchor.path, offset: query.start },
          focus: selection.anchor
        });
        editor.insertText(replacement);
        return true;
      },
      [editor]
    );

    const selectTagName = useCallback(
      (tagName: MarkdownTagName) => {
        if (!tagQuery) return;
        replaceTagQuery(tagQuery, `[${tagName}=`);
      },
      [tagQuery, replaceTagQuery]
    );

    const selectTagValue = useCallback(
      (tagName: MarkdownTagName, value: string) => {
        if (!tagQuery) return;
        const closeTag = `[/${tagName}]`;
        if (!replaceTagQuery(tagQuery, `[${tagName}=${value}]${closeTag}`)) {
          return;
        }
        editor.move({
          distance: closeTag.length,
          unit: "offset",
          reverse: true
        });
      },
      [editor, tagQuery, replaceTagQuery]
    );

    const handleChange = useCallback(
      (newValue: Descendant[]) => {
        const markdown = slateToMarkdown(newValue);
        if (singleLine && markdown.includes("\n")) {
          const joined = markdown.replace(/\s*\n\s*/g, " ");
          setMarkdown(joined, { focus: true });
          onChange?.(joined, editor);
          return;
        }

        onChange?.(markdown, editor);

        const { selection } = editor;
        if (mentions && selection && Range.isCollapsed(selection)) {
          const [start] = Range.edges(selection);

          let beforeIndex = start.offset - 1;
          let textBefore = "";

          const [node] = editor.node(start.path);
          if (node && Text.isText(node)) {
            while (beforeIndex >= 0) {
              const char = node.text[beforeIndex];
              if (char === "@") {
                textBefore = node.text.substring(beforeIndex + 1, start.offset);
                break;
              }
              if (/[\s*_`~|]/.test(char)) break;
              beforeIndex--;
            }
          }

          const mentionQuery =
            beforeIndex >= 0 &&
            Text.isText(node) &&
            node.text[beforeIndex] === "@" &&
            !findMarkdownEscapes(node.text).includes(beforeIndex - 1)
              ? {
                  path: start.path.join(","),
                  start: beforeIndex,
                  search: textBefore
                }
              : null;

          const dismissedMention = dismissedMentionRef.current;
          const isDismissed =
            !!dismissedMention &&
            !!mentionQuery &&
            dismissedMention.path === mentionQuery.path &&
            dismissedMention.start === mentionQuery.start &&
            dismissedMention.search === mentionQuery.search;
          if (!isDismissed) dismissedMentionRef.current = null;

          if (mentionQuery && !isDismissed) {
            openMentionRef.current = mentionQuery;
            setMentionSearch(mentionQuery.search);
            const domSelection = window.getSelection();
            if (domSelection && domSelection.rangeCount > 0) {
              setMentionAnchor(
                domSelection.getRangeAt(0).getBoundingClientRect()
              );
            }
          } else {
            openMentionRef.current = null;
            setMentionSearch(null);
            setMentionAnchor(null);
          }
        }

        const nextChannelQuery = mentions ? findChannelQuery() : null;
        if (
          dismissedChannelQueryRef.current &&
          isSameChannelQuery(dismissedChannelQueryRef.current, nextChannelQuery)
        ) {
          setChannelQuery(null);
        } else {
          dismissedChannelQueryRef.current = null;
          setChannelQuery(nextChannelQuery);
        }

        const nextTagQuery =
          hoverToolbar && styleFormatting ? findTagQuery() : null;
        if (dismissedTagQueryRef.current) {
          if (isSameTagQuery(dismissedTagQueryRef.current, nextTagQuery)) {
            setTagQuery(null);
            return;
          }
          dismissedTagQueryRef.current = null;
        }
        setTagQuery(nextTagQuery);
      },
      [
        editor,
        mentions,
        hoverToolbar,
        styleFormatting,
        onChange,
        findTagQuery,
        findChannelQuery,
        singleLine,
        setMarkdown
      ]
    );

    useEffect(() => {
      if (maxLength != null && editorValue.length > maxLength) {
        editor.delete();
      }
    }, [editor, editorValue, maxLength]);

    return (
      <MarkdownInputContext.Provider
        value={{
          activeFormats: formats,
          enableEmoticons: emoticons,
          enableHoverToolbar: hoverToolbar,
          enableEmojis: emojiPicker,
          labelFormatting,
          styleFormatting,
          onSendMessage,
          onSelectSticker
        }}
      >
        <Slate
          initialValue={editorValue}
          onChange={(newValue) => {
            setEditorValue(newValue);
            handleChange(newValue);
          }}
          editor={editor}
        >
          <div
            css={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              ...resolveResponsiveMerge(
                theme,
                { color, textColor, variant },
                ({ color: c, textColor: tc, variant: v }) => ({
                  ...resolveMarkdownStyles(theme, c, tc)[v]
                })
              ),
              ...(disabled && {
                opacity: 0.5,
                pointerEvents: "none",
                cursor: "not-allowed"
              }),
              ...((minHeight || maxHeight) && {
                minHeight,
                maxHeight,
                "& > [data-slate-editor]": { alignSelf: "stretch" }
              })
            }}
          >
            <HoverToolbar />
            <EmojiToolbar />
            {startContent}
            <Editable
              ref={inputRef}
              autoFocus={autoFocus && !disabled}
              readOnly={disabled}
              decorate={decorate}
              renderElement={renderElement}
              renderLeaf={renderLeaf}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              placeholder={placeholder ?? ""}
              renderPlaceholder={({
                children,
                attributes: { style, ref, ...attributes }
              }) => (
                <Typography
                  ref={ref ? (ref as any) : undefined}
                  {...attributes}
                  lineHeight={1}
                  position="absolute"
                  top={2}
                  left={1}
                  textColor="muted"
                  overflow="hidden"
                  textOverflow="ellipsis"
                  whiteSpace="nowrap"
                  css={{
                    pointerEvents: "none",
                    userSelect: "none",
                    opacity: 0.75,
                    verticalAlign: "middle"
                  }}
                >
                  {children}
                </Typography>
              )}
              css={{
                display: "block",
                position: "relative",
                flex: 1,
                minWidth: 0,
                padding: "0.25em",
                boxSizing: "border-box",
                overflowX: "hidden",
                wordBreak: "break-word",
                overflowWrap: "break-word",
                background: "transparent",
                border: "none",
                outline: "none",
                borderRadius: 0
              }}
              disabled={disabled}
              disableDefaultStyles
              spellCheck
            />

            {!disabled && (
              <ExpressionPickerTrigger
                emojiPicker={emojiPicker}
                gifPicker={gifPicker}
                stickerPicker={stickerPicker}
                gifTab={gifTab}
                stickerTab={stickerTab}
                timestampPicker={timestampPicker}
                alignTop={!!minHeight}
              />
            )}

            {endContent}

            {mentions && mentionSearch !== null && mentionAnchor && (
              <MentionPicker
                search={mentionSearch}
                onSelect={(mentionType, userId) => {
                  const { selection } = editor;
                  if (selection) {
                    const start = editor.before(selection.anchor, {
                      unit: "character",
                      distance: mentionSearch.length + 1
                    });
                    if (start) {
                      editor.select({
                        anchor: start,
                        focus: selection.anchor
                      });
                      editor.delete();
                    }
                  }
                  insertMention(editor, mentionType, userId);
                  setMentionSearch(null);
                  setMentionAnchor(null);
                }}
                onClose={() => {
                  dismissedMentionRef.current = openMentionRef.current;
                  setMentionSearch(null);
                  setMentionAnchor(null);
                }}
              />
            )}

            {channelQuery && mentionSearch === null && (
              <ChannelPicker
                search={channelQuery.search}
                onSelect={selectChannel}
                onClose={closeChannelPicker}
              />
            )}

            {tagQuery && mentionSearch === null && (
              <TagPicker
                query={tagQuery}
                onSelectName={selectTagName}
                onSelectValue={selectTagValue}
                onClose={() => {
                  dismissedTagQueryRef.current = tagQuery;
                  setTagQuery(null);
                }}
              />
            )}
          </div>
        </Slate>
      </MarkdownInputContext.Provider>
    );
  }
);

MarkdownInput.displayName = "MarkdownInput";

export { MarkdownInput };
