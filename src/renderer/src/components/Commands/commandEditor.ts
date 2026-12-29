import type { CommandOptionElement } from "@app-types/slate";
import type { APIApplicationCommandOption } from "@mutualzz/types";
import {
  createEditor,
  type Descendant,
  Editor,
  Element,
  Node,
  type NodeEntry,
  Path,
  type Point,
  Range,
  Text,
  Transforms
} from "slate";
import { withHistory } from "slate-history";
import { withReact } from "slate-react";
import { listNames } from "./commandNames";
import {
  getMaxLength,
  getMaxValues,
  isFileOption,
  isListOption,
  type OptionDraft,
  type PickedValue,
  readTypedValue
} from "./commandOptions";

type CommandOption = APIApplicationCommandOption;

export interface CommandField {
  option?: CommandOption;
  path: Path;
  start: number;
  text: string;
}

const isOptionNode = (node: Node): node is CommandOptionElement =>
  Element.isElement(node) && node.type === "commandOption";

export const getPrefix = (fullName: string) => `/${fullName} `;

const createOptionNode = (
  name: string,
  { text, value, values }: OptionDraft = { text: "" }
): CommandOptionElement => ({
  type: "commandOption",
  name,
  ...(value !== undefined && { picked: { text, value } }),
  ...(values && { values }),
  children: [{ text }]
});

export const listOptionNodes = (editor: Editor) =>
  Array.from(
    Editor.nodes<CommandOptionElement>(editor, { at: [], match: isOptionNode })
  );

const findOptionPath = (editor: Editor, name: string) =>
  listOptionNodes(editor).find(([node]) => node.name === name)?.[1];

export const listMissingOptions = (
  editor: Editor,
  options: CommandOption[]
) => {
  const names = new Set(listOptionNodes(editor).map(([node]) => node.name));
  return options.filter((option) => !names.has(option.name));
};

export const readDrafts = (
  editor: Editor,
  options: CommandOption[],
  locale: string | undefined
): Record<string, OptionDraft> =>
  Object.fromEntries(
    listOptionNodes(editor).flatMap(([node]) => {
      const option = options.find(({ name }) => name === node.name);
      if (!option) return [];

      const text = Node.string(node);
      const value =
        node.picked?.text === text
          ? node.picked.value
          : readTypedValue(option, text, locale);
      return [[node.name, { text, value, values: node.values }]];
    })
  );

const toField = (
  editor: Editor,
  [node, path]: NodeEntry<Text>,
  options: CommandOption[],
  prefix: string
): CommandField => {
  const parent = Node.parent(editor, path);
  if (isOptionNode(parent))
    return {
      option: options.find(({ name }) => name === parent.name),
      path,
      start: 0,
      text: node.text
    };

  const start = Editor.isStart(editor, { path, offset: 0 }, [])
    ? prefix.length
    : 0;
  return { path, start, text: node.text.slice(start) };
};

export const readActiveField = (
  editor: Editor,
  options: CommandOption[],
  prefix: string
): CommandField | null => {
  const { selection } = editor;
  if (!selection || Range.isExpanded(selection)) return null;

  const { path, offset } = selection.anchor;
  const field = toField(
    editor,
    [Node.leaf(editor, path), path],
    options,
    prefix
  );
  return offset < field.start ? null : field;
};

export const findLooseText = (
  editor: Editor,
  options: CommandOption[],
  prefix: string
) =>
  Array.from(Node.texts(editor))
    .map((entry) => toField(editor, entry, options, prefix))
    .find((field) => !field.option && field.text.trim());

export const toPlainText = (nodes: Descendant[]): string =>
  nodes
    .flatMap((node) => {
      if (Text.isText(node)) return node.text.trim();
      if (!isOptionNode(node)) return toPlainText(node.children);
      const text = [
        ...(node.values ?? []).map((picked) => picked.text),
        Node.string(node).trim()
      ]
        .filter(Boolean)
        .join(", ");
      return text && `${node.name}:${text}`;
    })
    .filter(Boolean)
    .join(" ");

export const findStop = (
  editor: Editor,
  isForward: boolean
): Point | undefined => {
  if (!editor.selection) return undefined;
  const { path: currentPath } = editor.selection.focus;
  const firstPath = Editor.start(editor, []).path;
  const lastPath = Editor.end(editor, []).path;

  const stops = Array.from(Node.texts(editor)).filter(
    ([node, path]) =>
      node.text !== "" ||
      isOptionNode(Node.parent(editor, path)) ||
      [firstPath, lastPath, currentPath].some((kept) => Path.equals(kept, path))
  );
  const index = stops.findIndex(([, path]) => Path.equals(path, currentPath));
  const next = stops[index + (isForward ? 1 : -1)];
  return next && { path: next[1], offset: isForward ? 0 : next[0].text.length };
};

export const moveSideways = (
  editor: Editor,
  isForward: boolean,
  isSelecting: boolean
) => {
  const { selection } = editor;
  if (!selection || (!isSelecting && Range.isExpanded(selection))) return false;

  const { path, offset } = selection.focus;
  const edge = isForward ? Node.leaf(editor, path).text.length : 0;
  const stop = offset === edge ? findStop(editor, isForward) : undefined;
  if (!stop) return false;

  Transforms.select(
    editor,
    isSelecting ? { anchor: selection.anchor, focus: stop } : stop
  );
  return true;
};

export const selectOption = (editor: Editor, name: string) => {
  const path = findOptionPath(editor, name);
  if (path) Transforms.select(editor, Editor.end(editor, path));
};

export const selectEnd = (editor: Editor) =>
  Transforms.select(editor, Editor.end(editor, []));

export const insertOption = (
  editor: Editor,
  name: string,
  field?: CommandField
) => {
  Editor.withoutNormalizing(editor, () => {
    if (field) {
      const { path, start, text } = field;
      Transforms.select(editor, {
        anchor: { path, offset: start },
        focus: { path, offset: start + text.length }
      });
      if (text) Transforms.delete(editor);
      else Transforms.collapse(editor, { edge: "end" });
    } else selectEnd(editor);
    Transforms.insertNodes(editor, createOptionNode(name));
  });
  selectOption(editor, name);
};

export const removeOption = (editor: Editor, name: string) => {
  const path = findOptionPath(editor, name);
  if (path) Transforms.removeNodes(editor, { at: path });
};

export const setOptionDraft = (
  editor: Editor,
  name: string,
  { text, value }: OptionDraft
) => {
  const path = findOptionPath(editor, name);
  if (!path) return;

  Editor.withoutNormalizing(editor, () => {
    Transforms.insertText(editor, text, { at: Editor.range(editor, path) });
    if (value === undefined)
      Transforms.unsetNodes(editor, "picked", { at: path });
    else Transforms.setNodes(editor, { picked: { text, value } }, { at: path });
  });
};

const clearFile = (
  editor: Editor,
  options: CommandOption[],
  prefix: string
) => {
  const field = readActiveField(editor, options, prefix);
  if (!field?.option || !isFileOption(field.option) || !field.text)
    return false;

  setOptionDraft(editor, field.option.name, { text: "" });
  return true;
};

const readValues = (editor: Editor, name: string) =>
  listOptionNodes(editor).find(([node]) => node.name === name)?.[0].values ??
  [];

const setValues = (editor: Editor, name: string, values: PickedValue[]) => {
  const path = findOptionPath(editor, name);
  if (path) Transforms.setNodes(editor, { values }, { at: path });
};

export const addOptionValue = (
  editor: Editor,
  option: CommandOption,
  picked: PickedValue
) => {
  const values = readValues(editor, option.name);
  if (values.length >= getMaxValues(option)) return false;

  Editor.withoutNormalizing(editor, () => {
    setValues(editor, option.name, [...values, picked]);
    setOptionDraft(editor, option.name, { text: "" });
  });
  return values.length + 1 < getMaxValues(option);
};

export const removeOptionValue = (
  editor: Editor,
  name: string,
  position: number
) =>
  setValues(
    editor,
    name,
    readValues(editor, name).filter((_picked, index) => index !== position)
  );

export const createCommandEditor = (
  fullName: string,
  options: CommandOption[],
  drafts: Record<string, OptionDraft> = {}
) => {
  const editor = withHistory(withReact(createEditor()));
  const prefix = getPrefix(fullName);
  const { isInline, insertText, deleteBackward, deleteForward } = editor;

  editor.isInline = (element) => isOptionNode(element) || isInline(element);

  editor.insertText = (text, insertOptions) => {
    const line = text.replace(/\s*\n\s*/g, " ");
    const { selection } = editor;
    const field = readActiveField(editor, options, prefix);

    if (line === ":" && field && !field.option) {
      const typedName = field.text.trim().toLowerCase();
      const named = listMissingOptions(editor, options).find((option) =>
        listNames(option).includes(typedName)
      );
      if (named) {
        insertOption(editor, named.name, field);
        return;
      }
    }

    const isInOneText =
      !!selection && Path.equals(selection.anchor.path, selection.focus.path);
    const current =
      isInOneText &&
      toField(
        editor,
        [Node.leaf(editor, selection.anchor.path), selection.anchor.path],
        options,
        prefix
      );
    if (!current || !current.option) {
      insertText(line, insertOptions);
      return;
    }
    if (isFileOption(current.option)) return;
    if (
      isListOption(current.option) &&
      readValues(editor, current.option.name).length >=
        getMaxValues(current.option)
    )
      return;

    const [start, end] = Range.edges(selection);
    const room =
      getMaxLength(current.option) -
      current.text.length +
      (end.offset - start.offset);
    if (room > 0) insertText(line.slice(0, room), insertOptions);
  };

  editor.insertData = (data) => {
    const text = data.getData("text/plain");
    if (!text) return;
    if (editor.selection && Range.isExpanded(editor.selection))
      Editor.deleteFragment(editor);
    Editor.insertText(editor, text);
  };

  editor.setFragmentData = (data) =>
    data.setData("text/plain", toPlainText(editor.getFragment()));

  editor.insertBreak = () => undefined;
  editor.insertSoftBreak = () => undefined;

  editor.deleteBackward = (unit) => {
    const { selection } = editor;
    if (!selection || Range.isExpanded(selection)) {
      deleteBackward(unit);
      return;
    }
    if (clearFile(editor, options, prefix)) return;

    const { path, offset } = selection.anchor;
    if (offset > 0) {
      const before = Editor.before(editor, selection.anchor, { unit });
      const start =
        before && Path.equals(before.path, path) ? before : { path, offset: 0 };
      Transforms.delete(editor, {
        at: { anchor: start, focus: selection.anchor }
      });
      return;
    }

    const field = readActiveField(editor, options, prefix);
    const { length: valueCount } = field?.option
      ? readValues(editor, field.option.name)
      : [];
    if (field?.option && valueCount > 0)
      removeOptionValue(editor, field.option.name, valueCount - 1);
    else if (field?.option && !field.option.required && !field.text)
      removeOption(editor, field.option.name);
    else moveSideways(editor, false, false);
  };

  editor.deleteForward = (unit) => {
    const { selection } = editor;
    if (!selection || Range.isExpanded(selection)) {
      deleteForward(unit);
      return;
    }
    if (clearFile(editor, options, prefix)) return;

    const { path, offset } = selection.anchor;
    const { length } = Node.leaf(editor, path).text;
    if (offset === length) return;

    const after = Editor.after(editor, selection.anchor, { unit });
    const end =
      after && Path.equals(after.path, path) ? after : { path, offset: length };
    Transforms.delete(editor, { at: { anchor: selection.anchor, focus: end } });
  };

  const shown = options.filter(
    (option) =>
      option.required ||
      drafts[option.name]?.text ||
      drafts[option.name]?.values?.length
  );
  editor.children = [
    {
      type: "line",
      children: [
        { text: prefix },
        ...shown.flatMap(({ name }) => [
          createOptionNode(name, drafts[name]),
          { text: "" }
        ])
      ]
    }
  ];
  const firstEmpty = shown.find(
    ({ name }) => !drafts[name]?.text && !drafts[name]?.values?.length
  );
  if (firstEmpty) selectOption(editor, firstEmpty.name);
  else selectEnd(editor);

  return editor;
};
