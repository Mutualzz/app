import { Path, Range, type Editor } from "slate";

export interface MarkdownWrapTag {
  name: string;
  resolve: (value: string) => string | null;
}

export function wrapSelectionWithTag(
  editor: Editor,
  tag: MarkdownWrapTag,
  valueInput: string
) {
  const { selection } = editor;
  if (!selection || Range.isCollapsed(selection)) return;

  const value = valueInput.trim();
  if (!tag.resolve(value)) return;

  const [start, end] = Range.edges(selection);
  if (!Path.equals(start.path, end.path)) return;

  const closeTag = `[/${tag.name}]`;
  const openTagPattern = new RegExp(`\\[${tag.name}=([^\\]]+)\\]$`, "i");

  const path = start.path;
  const text = editor.string(path);
  const selectionStart = start.offset;
  const selectionEnd = end.offset;
  const selected = text.slice(selectionStart, selectionEnd);

  const before = text.slice(0, selectionStart);
  const after = text.slice(selectionEnd);
  const openMatch = before.match(openTagPattern);
  const closeMatch = after.startsWith(closeTag);

  const replaceLine = (nextText: string, nextStart: number) => {
    editor.delete({
      at: {
        anchor: { path, offset: 0 },
        focus: { path, offset: text.length }
      }
    });
    editor.insertText(nextText, { at: { path, offset: 0 } });
    editor.select({
      anchor: { path, offset: nextStart },
      focus: { path, offset: nextStart + selected.length }
    });
  };

  if (openMatch && closeMatch) {
    const existing = openMatch[1];
    const existingOpenTag = openMatch[0];
    const outerStart = selectionStart - existingOpenTag.length;
    const outerEnd = selectionEnd + closeTag.length;
    const sameValue =
      existing.toLowerCase() === value.toLowerCase() ||
      tag.resolve(existing) === tag.resolve(value);

    if (sameValue) {
      replaceLine(
        text.slice(0, outerStart) + selected + text.slice(outerEnd),
        outerStart
      );
      return;
    }

    const newOpenTag = `[${tag.name}=${value}]`;
    replaceLine(
      text.slice(0, outerStart) +
        newOpenTag +
        selected +
        closeTag +
        text.slice(outerEnd),
      outerStart + newOpenTag.length
    );
    return;
  }

  const openTag = `[${tag.name}=${value}]`;
  editor.delete({
    at: {
      anchor: { path, offset: selectionStart },
      focus: { path, offset: selectionEnd }
    }
  });
  editor.insertText(`${openTag}${selected}${closeTag}`, {
    at: { path, offset: selectionStart }
  });
  editor.select({
    anchor: { path, offset: selectionStart + openTag.length },
    focus: { path, offset: selectionStart + openTag.length + selected.length }
  });
}

export function getActiveTagValue(editor: Editor, tagName: string) {
  const { selection } = editor;
  if (!selection) return null;

  const [start, end] = Range.edges(selection);
  if (!Path.equals(start.path, end.path)) return null;

  const text = editor.string(start.path);
  const tagPattern = new RegExp(
    `\\[${tagName}=([^\\]]+)\\]([\\s\\S]*?)\\[\\/${tagName}\\]`,
    "gi"
  );

  let activeValue: string | null = null;
  let match: RegExpExecArray | null;

  while ((match = tagPattern.exec(text))) {
    const contentStart = match.index + match[0].length - match[2].length - `[/${tagName}]`.length;
    const contentEnd = contentStart + match[2].length;

    if (start.offset >= contentStart && end.offset <= contentEnd)
      activeValue = match[1];
  }

  return activeValue;
}
