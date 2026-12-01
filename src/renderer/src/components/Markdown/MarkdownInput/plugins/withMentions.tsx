import { isInsideInlineCode } from "@components/Markdown/ChannelPicker/ChannelPicker.helpers";
import { type Editor, Element, Path, Range, Text, type TextUnit } from "slate";
import { type MentionType } from "@mutualzz/types";
import { appUrlAtEndRegex } from "@utils/appUrl";
import { parseTextPill, type TextPill } from "@utils/textPill";
import { isLineInsideCodeBlock } from "../codeBlockDecorations";

const findTypedPill = (
  textBefore: string,
  typed: string
): { start: number; pill: TextPill } | null => {
  if (typed === ">") {
    const start = textBefore.lastIndexOf("<");
    if (start === -1) return null;

    const pill = parseTextPill(`${textBefore.slice(start)}>`);
    return pill && { start, pill };
  }

  if (typed !== " ") return null;
  const match = appUrlAtEndRegex.exec(textBefore);
  const pill = match && parseTextPill(match[0]);
  return pill && { start: match.index, pill };
};

const isMentionPill = (element: Element) =>
  element.type === "mention" ||
  element.type === "channelLink" ||
  element.type === "appLink" ||
  element.type === "timestamp";

export const withMentions = (editor: Editor) => {
  const { isInline, isVoid, markableVoid, insertText, deleteBackward } = editor;

  editor.isInline = (element: Element) =>
    isMentionPill(element) ? true : isInline(element);

  editor.isVoid = (element: Element) =>
    isMentionPill(element) ? true : isVoid(element);

  editor.markableVoid = (element: Element) =>
    isMentionPill(element) || markableVoid(element);

  editor.isSelectable = (element: Element) => !isMentionPill(element);

  editor.insertText = (text, options) => {
    const { selection } = editor;

    if (selection && Range.isCollapsed(selection)) {
      const { path, offset } = selection.anchor;
      const [node] = editor.node(path);
      const textBefore = Text.isText(node) ? node.text.slice(0, offset) : "";
      const match = findTypedPill(textBefore, text);

      if (
        match &&
        !isInsideInlineCode(textBefore.slice(0, match.start)) &&
        !isLineInsideCodeBlock(editor.children, path[0])
      ) {
        editor.select({
          anchor: { path, offset: match.start },
          focus: selection.anchor
        });
        editor.delete();
        insertTextPill(editor, match.pill, text === " ");
        return;
      }
    }

    insertText(text, options);
  };

  editor.deleteBackward = (unit: TextUnit) => {
    const { selection } = editor;

    if (selection && Range.isCollapsed(selection) && unit === "character") {
      const { path, offset } = selection.anchor;
      const lastIndex = path[path.length - 1];

      if (offset === 0 && lastIndex > 0) {
        const prevPath = Path.previous(path);
        const [prevNode] = editor.node(prevPath);

        if (Element.isElement(prevNode) && isMentionPill(prevNode)) {
          editor.removeNodes({ at: prevPath });
          return;
        }
      }
    }

    deleteBackward(unit);
  };

  return editor;
};

export function insertMention(
  editor: Editor,
  mentionType: MentionType,
  id: string,
  addSpace = true
) {
  editor.insertNodes({
    type: "mention",
    mentionType,
    id,
    children: [{ text: "" }]
  });
  editor.move({ unit: "offset" });

  if (addSpace) editor.insertText(" ");
}

export function insertTextPill(
  editor: Editor,
  pill: TextPill,
  addSpace = true
) {
  editor.insertNodes({ ...pill, children: [{ text: "" }] });
  editor.move({ unit: "offset" });

  if (addSpace) editor.insertText(" ");
}
