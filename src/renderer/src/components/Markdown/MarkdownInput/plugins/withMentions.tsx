import { isInsideInlineCode } from "@components/Markdown/ChannelPicker/ChannelPicker.helpers";
import {
  type Editor,
  Element,
  Path,
  Range,
  Text,
  type TextUnit,
  Transforms
} from "slate";
import { type MentionType } from "@mutualzz/types";
import { maskMarkdownEscapes } from "@mutualzz/validators";
import { appUrlAtEndRegex } from "@utils/appUrl";
import { parseTextPill, type TextPill } from "@utils/textPill";
import { isLineInsideCodeBlock } from "../codeBlockDecorations";
import { slateToMarkdown } from "@utils/slateToMarkdown";

const findTypedPill = (
  textBefore: string,
  typed: string
): { start: number; pill: TextPill } | null => {
  if (typed === ">") {
    const start = maskMarkdownEscapes(textBefore).lastIndexOf("<");
    if (start === -1) return null;

    const pill = parseTextPill(`${textBefore.slice(start)}>`);
    return pill && { start, pill };
  }

  if (typed !== " ") return null;
  const match = appUrlAtEndRegex.exec(maskMarkdownEscapes(textBefore));
  const pill =
    match &&
    parseTextPill(textBefore.slice(match.index, match.index + match[0].length));
  return pill && { start: match.index, pill };
};

const isMentionPill = (element: Element) =>
  element.type === "mention" ||
  element.type === "channelLink" ||
  element.type === "commandMention" ||
  element.type === "appLink" ||
  element.type === "timestamp";

const isEscapableInline = (element: Element) =>
  isMentionPill(element) ||
  element.type === "emoji" ||
  element.type === "customEmoji";

const escapeNextInline = (editor: Editor) => {
  const { selection } = editor;
  if (!selection || !Range.isCollapsed(selection)) return false;

  const { path, offset } = selection.anchor;
  const [node] = editor.node(path);
  if (!Text.isText(node) || offset !== node.text.length) return false;
  if (isLineInsideCodeBlock(editor.children, path[0])) return false;

  const nextPath = Path.next(path);
  if (!editor.hasPath(nextPath)) return false;

  const [nextNode] = editor.node(nextPath);
  if (!Element.isElement(nextNode) || !isEscapableInline(nextNode))
    return false;

  const raw = slateToMarkdown([nextNode]);
  editor.withoutNormalizing(() => {
    Transforms.insertText(editor, `\\${raw}`, { at: selection.anchor });
    Transforms.removeNodes(editor, { at: nextPath });
  });
  editor.select({ path, offset: offset + 1 });
  return true;
};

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
    if (text === "\\" && escapeNextInline(editor)) return;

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
