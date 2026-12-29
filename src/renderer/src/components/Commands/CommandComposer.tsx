import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import {
  acceptFor,
  isAllowedFile
} from "@components/MessageComponents/botModalAnswers";
import { UserAvatar } from "@components/User/UserAvatar";
import {
  type APIApplicationCommandOption,
  ApplicationCommandOptionType
} from "@mutualzz/types";
import { formatColor, styled } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme, useUiLocale } from "@mutualzz/ui-web";
import { PaperPlaneRightIcon, XIcon } from "@phosphor-icons/react";
import type { CommandRun } from "@stores/Command.store";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { formatBytes } from "@utils/formatBytes";
import { ACCEPTED_MIME_TYPES, MAX_FILE_SIZE } from "@utils/uploadLimits";
import { observer } from "mobx-react-lite";
import {
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from "react";
import { useTranslation } from "react-i18next";
import { Node, type Path, Text } from "slate";
import {
  Editable,
  ReactEditor,
  type RenderElementProps,
  type RenderLeafProps,
  Slate
} from "slate-react";
import {
  addOptionValue,
  createCommandEditor,
  findLooseText,
  findStop,
  getPrefix,
  insertOption,
  listMissingOptions,
  moveSideways,
  readActiveField,
  readDrafts,
  removeOption,
  removeOptionValue,
  selectEnd,
  selectOption,
  setOptionDraft,
  toPlainText
} from "./commandEditor";
import {
  getMaxValues,
  hasAutocomplete,
  isFileOption,
  isFilled,
  isListOption,
  type OptionDraft,
  type OptionProblem,
  type PickedValue,
  picksFromList,
  readOption
} from "./commandOptions";
import { CommandCooldown } from "./CommandCooldown";
import { getDescription, getName, listNames } from "./commandNames";
import { CommandPopup, CommandPopupRow } from "./CommandPopup";
import { formatDate, readDate } from "./optionDates";
import { hasPicker, OptionPicker } from "./OptionPicker";
import { OptionValueIcon } from "./OptionValueIcon";
import type { PickedCommand } from "./pickedCommand";
import { useAutocomplete } from "./useAutocomplete";
import { useCommandCooldown } from "./useCommandCooldown";
import { useEmojiSuggestions } from "./useEmojiSuggestions";
import { useOptionSuggestions } from "./useOptionSuggestions";

export interface CommandComposerHandle {
  addFiles: (files: File[]) => boolean;
}

interface Props extends PickedCommand {
  ref?: Ref<CommandComposerHandle>;
  channel: Channel | null | undefined;
  space: Space | null | undefined;
  onRun: (run: CommandRun) => void;
  onCancel: () => void;
  onEditName: (text: string) => void;
}

const QUIET_PROBLEMS: OptionProblem["key"][] = [
  "required",
  "choose",
  "pickDate",
  "pickTime",
  "pickColor",
  "pickFile"
];

const FILE_KINDS = ["image", "video", "audio"];

const OptionPill = styled("span")<{ $isActive: boolean; $isInvalid: boolean }>(
  ({ theme, $isActive, $isInvalid }) => ({
    display: "inline-flex",
    alignItems: "stretch",
    maxWidth: "100%",
    margin: `0 ${theme.spacing(0.75)}`,
    borderRadius: 6,
    verticalAlign: "middle",
    overflow: "hidden",
    cursor: "text",
    border: `1px solid ${
      $isInvalid
        ? theme.colors.danger
        : $isActive
          ? theme.colors.primary
          : formatColor(theme.typography.colors.muted, {
              alpha: 35,
              format: "hexa"
            })
    }`
  })
);

const OptionName = styled("span")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  padding: `0 ${theme.spacing(1.5)}`,
  whiteSpace: "nowrap",
  userSelect: "none",
  color: theme.typography.colors.secondary,
  background: formatColor(theme.typography.colors.muted, {
    alpha: 18,
    format: "hexa"
  })
}));

const OptionValue = styled("span")(({ theme }) => ({
  minWidth: "3ch",
  padding: `${theme.spacing(0.75)} ${theme.spacing(1.5)}`,
  overflowWrap: "anywhere"
}));

const OptionValues = styled("span")(({ theme }) => ({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: theme.spacing(0.75),
  minWidth: 0,
  paddingLeft: theme.spacing(1)
}));

const ValueChip = styled("span")(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  maxWidth: "100%",
  paddingLeft: theme.spacing(1),
  borderRadius: 4,
  lineHeight: 1.5,
  overflowWrap: "anywhere",
  userSelect: "none",
  background: formatColor(theme.colors.primary, { alpha: 18, format: "hexa" })
}));

const CommandName = styled("span")(({ theme }) => ({
  fontWeight: 600,
  color: theme.colors.primary
}));

const RemoveButton = styled("button")(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  padding: `0 ${theme.spacing(1)}`,
  border: "none",
  background: "transparent",
  color: theme.typography.colors.muted,
  cursor: "pointer",
  "&:hover": { color: theme.typography.colors.primary }
}));

const EndButton = styled("button")(({ theme }) => ({
  padding: `${theme.spacing(0.75)} ${theme.spacing(1)}`,
  border: "none",
  outline: "none",
  borderRadius: 6,
  background: "transparent",
  color: theme.typography.colors.muted,
  font: "inherit",
  cursor: "pointer",
  "&:focus-visible": {
    background: formatColor(theme.typography.colors.muted, {
      alpha: 18,
      format: "hexa"
    })
  }
}));

export const CommandComposer = observer(
  ({ channel, space, onRun, onCancel, onEditName, ref, ...picked }: Props) => {
    const { label: commandLabel, options, bot } = picked;
    const { t } = useTranslation("chat");
    const { t: tCommon } = useTranslation("common");
    const { theme } = useTheme();
    const locale = useUiLocale();
    const prefix = getPrefix(commandLabel);
    const cooldownSeconds = useCommandCooldown(channel, picked.command);
    const [editor] = useState(() =>
      createCommandEditor(commandLabel, options, picked.drafts)
    );
    const [, setEdit] = useState({});
    const [isFocused, setIsFocused] = useState(false);
    const [picking, setPicking] = useState({ key: "", index: 0 });
    const [showProblems, setShowProblems] = useState(false);
    const [refusedFile, setRefusedFile] = useState<{
      optionName: string;
      problem: string;
    } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const fileOptionRef = useRef<APIApplicationCommandOption | null>(null);

    const drafts = readDrafts(editor, options, locale);
    const missingOptions = listMissingOptions(editor, options);
    const activeField = isFocused
      ? readActiveField(editor, options, prefix)
      : null;
    const activeOption = activeField?.option;
    const isSearching = !!activeField && !activeOption;
    const search = isSearching ? activeField.text.trim().toLowerCase() : "";
    const startsWithSearch = (option: APIApplicationCommandOption) =>
      listNames(option).some((name) => name.startsWith(search));
    const foundOptions = isSearching
      ? missingOptions
          .filter((option) =>
            listNames(option).some((name) => name.includes(search))
          )
          .sort(
            (first, second) =>
              Number(startsWithSearch(second)) - Number(startsWithSearch(first))
          )
      : [];
    const activeDraft = activeOption && drafts[activeOption.name];
    const isPicked = isFilled(activeDraft);
    const activeValues = activeDraft?.values ?? [];
    const isFull =
      !!activeOption &&
      isListOption(activeOption) &&
      activeValues.length >= getMaxValues(activeOption);
    const autocomplete = useAutocomplete({
      channel,
      picked,
      option: isPicked ? undefined : activeOption,
      text: activeDraft?.text ?? "",
      drafts
    });
    const listedSuggestions = useOptionSuggestions(
      activeOption,
      isPicked ? "" : (activeDraft?.text ?? ""),
      space,
      activeValues
    );

    const isEmojiOption =
      activeOption?.type === ApplicationCommandOptionType.Emoji;
    const emojiSuggestions = useEmojiSuggestions(
      isEmojiOption,
      isPicked ? "" : (activeDraft?.text ?? ""),
      channel
    );

    const chooseSuggestions = () => {
      if (isFull) return [];
      if (autocomplete.isEnabled) return autocomplete.suggestions;
      return isEmojiOption ? emojiSuggestions : listedSuggestions;
    };
    const suggestions = chooseSuggestions();

    const rowCount = isSearching ? foundOptions.length : suggestions.length;
    const rowsKey = `${activeField?.path.join(".")}:${activeValues.length}:${activeField?.text}`;
    const firstIndex = (isSearching ? !search : isPicked) ? -1 : 0;
    const selectedIndex = autocomplete.isLoading
      ? -1
      : Math.min(
          picking.key === rowsKey ? picking.index : firstIndex,
          rowCount - 1
        );
    const setSelected = (index: number) => setPicking({ key: rowsKey, index });

    useEffect(() => ReactEditor.focus(editor), [editor]);

    useEffect(() => {
      const cancelFromPage = (event: globalThis.KeyboardEvent) => {
        if (
          event.key === "Escape" &&
          !event.defaultPrevented &&
          document.activeElement === document.body
        )
          onCancel();
      };

      window.addEventListener("keydown", cancelFromPage);
      return () => window.removeEventListener("keydown", cancelFromPage);
    }, [onCancel]);

    const describeProblem = (problem: OptionProblem) => {
      switch (problem.key) {
        case "tooShort":
          return t("components.tooShort", { number: problem.value });
        case "pickDate":
        case "pickTime":
        case "pickColor":
          return t(`components.${problem.key}`);
        case "minDate":
        case "maxDate": {
          const date = readDate(problem.date, problem.style);
          return t(
            problem.key === "minDate"
              ? "commands.problems.min"
              : "commands.problems.max",
            { value: date && formatDate(date, problem.style, locale) }
          );
        }
        case "pickFile":
          return t("commands.chooseFile");
        default:
          return t(
            `commands.problems.${problem.key}`,
            "value" in problem ? { value: problem.value } : {}
          );
      }
    };

    const activeProblem = activeOption
      ? readOption(activeOption, activeDraft).problem
      : undefined;

    const focusOption = (name: string) => {
      selectOption(editor, name);
      ReactEditor.focus(editor);
    };

    const focusEnd = () => {
      selectEnd(editor);
      ReactEditor.focus(editor);
    };

    const handleBlur = (event: FocusEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget))
        setIsFocused(false);
    };

    const handleEdit = () => {
      if (Node.string(Node.leaf(editor, [0, 0])).startsWith(prefix))
        setEdit({});
      else onEditName(toPlainText(editor.children));
    };

    const pickDraft = (
      option: APIApplicationCommandOption,
      draft: OptionDraft
    ) => {
      if (isListOption(option)) {
        const hasRoom = addOptionValue(editor, option, draft as PickedValue);
        if (hasRoom) {
          focusOption(option.name);
          return;
        }
      } else setOptionDraft(editor, option.name, draft);

      const missing = listMissingOptions(editor, options);
      const currentDrafts = readDrafts(editor, options, locale);
      const next = options.find(
        (other) =>
          other.name !== option.name &&
          !missing.includes(other) &&
          readOption(other, currentDrafts[other.name]).value === undefined
      );
      if (next) focusOption(next.name);
      else focusEnd();
    };

    const findFileProblem = (
      option: APIApplicationCommandOption,
      file: File
    ) => {
      const fileTypes = "fileTypes" in option ? option.fileTypes : undefined;
      if (!isAllowedFile({ fileTypes }, file))
        return t("commands.problems.fileType", {
          value: fileTypes
            ?.map((fileType) =>
              FILE_KINDS.includes(fileType)
                ? t(`commands.fileKinds.${fileType}`)
                : fileType
            )
            .join(", ")
        });
      return file.size > MAX_FILE_SIZE
        ? t("commands.problems.fileTooBig", {
            value: formatBytes(MAX_FILE_SIZE)
          })
        : null;
    };

    const takeFiles = (
      placed: { option: APIApplicationCommandOption; file: File }[]
    ) => {
      let refused: typeof refusedFile = null;

      for (const { option, file } of placed) {
        if (listMissingOptions(editor, options).includes(option))
          insertOption(editor, option.name);

        const problem = findFileProblem(option, file);
        if (problem) refused = { optionName: option.name, problem };
        else pickDraft(option, { text: file.name, value: file });
      }

      setRefusedFile(refused);
      if (refused) focusOption(refused.optionName);
    };

    const addFiles = (files: File[]) => {
      const active = readActiveField(editor, options, prefix)?.option;
      const fileOptions = options.filter(isFileOption);
      const room = new Map(
        fileOptions.map((option) => {
          const draft = drafts[option.name];
          if (isListOption(option))
            return [
              option,
              getMaxValues(option) - (draft?.values?.length ?? 0)
            ];
          return [option, option === active || !draft?.value ? 1 : 0];
        })
      );
      if (![...room.values()].some((count) => count > 0))
        for (const option of fileOptions)
          if (!isListOption(option)) room.set(option, 1);

      const placed = files.flatMap((file) => {
        const openOptions = fileOptions
          .filter((option) => (room.get(option) ?? 0) > 0)
          .sort(
            (first, second) =>
              Number(second === active) - Number(first === active)
          );
        const option =
          openOptions.find((candidate) => !findFileProblem(candidate, file)) ??
          openOptions[0];
        if (!option) return [];
        room.set(option, (room.get(option) ?? 0) - 1);
        return [{ option, file }];
      });

      if (placed.length > 0) takeFiles(placed);
      return files.length > 0 && fileOptions.length > 0;
    };

    useImperativeHandle(ref, () => ({ addFiles }));

    const openFilePicker = (option: APIApplicationCommandOption) => {
      const input = fileInputRef.current;
      if (!input) return;
      const fileTypes = "fileTypes" in option ? option.fileTypes : undefined;
      fileOptionRef.current = option;
      input.accept = acceptFor({ fileTypes }) ?? ACCEPTED_MIME_TYPES;
      input.multiple = isListOption(option);
      input.click();
    };

    const pickRow = (index: number) => {
      if (activeOption && isFileOption(activeOption))
        openFilePicker(activeOption);
      else if (activeOption) {
        const { label, value } = suggestions[index];
        if (value !== undefined)
          pickDraft(activeOption, { text: label, value });
      } else if (activeField) {
        insertOption(editor, foundOptions[index].name, activeField);
        ReactEditor.focus(editor);
      }
    };

    const run = () => {
      if (cooldownSeconds > 0) return;

      const looseText = findLooseText(editor, options, prefix);
      if (looseText) {
        setShowProblems(true);
        editor.select({
          path: looseText.path,
          offset: looseText.start + looseText.text.length
        });
        ReactEditor.focus(editor);
        return;
      }

      const results = options.map((option) => ({
        option,
        ...readOption(option, drafts[option.name])
      }));
      const invalid = results.find((result) => result.problem);

      if (invalid) {
        setShowProblems(true);
        if (missingOptions.includes(invalid.option))
          insertOption(editor, invalid.option.name);
        focusOption(invalid.option.name);
        return;
      }

      onRun({
        ...picked,
        typed: { ...picked, drafts },
        options: results.flatMap(({ option, value }) =>
          value === undefined ? [] : { name: option.name, value }
        )
      });
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.nativeEvent.isComposing) return;

      const canPick = selectedIndex >= 0 && rowCount > 0;
      const hasModifier = event.ctrlKey || event.altKey || event.metaKey;

      const pressTab = () => {
        const skipsOption =
          !!activeOption && !activeOption.required && !activeDraft?.text;
        const row = isSearching ? Math.max(selectedIndex, 0) : selectedIndex;
        if (!event.shiftKey && !skipsOption && row >= 0 && row < rowCount) {
          pickRow(row);
          return true;
        }

        const stop = findStop(editor, !event.shiftKey);
        if (!stop) return false;
        const { length } = Node.leaf(editor, stop.path).text;
        editor.select({ path: stop.path, offset: length });
        return true;
      };

      const press = () => {
        switch (event.key) {
          case "Escape":
            onCancel();
            return true;
          case "Enter":
            if (canPick) pickRow(selectedIndex);
            else run();
            return true;
          case "Tab":
            return pressTab();
          case "ArrowDown":
          case "ArrowUp":
            if (rowCount === 0 || hasModifier || event.shiftKey) return false;
            if (event.key === "ArrowDown")
              setSelected((selectedIndex + 1) % rowCount);
            else
              setSelected(
                selectedIndex <= 0 ? rowCount - 1 : selectedIndex - 1
              );
            return true;
          case "ArrowLeft":
          case "ArrowRight":
            return (
              !hasModifier &&
              moveSideways(editor, event.key === "ArrowRight", event.shiftKey)
            );
          default:
            return false;
        }
      };

      if (!press()) return;
      event.preventDefault();
      event.stopPropagation();
    };

    const hasNoMatches =
      !!activeOption &&
      picksFromList(activeOption) &&
      !!activeDraft?.text.trim() &&
      suggestions.length === 0;

    const isSearchingNumber =
      !!activeOption &&
      hasAutocomplete(activeOption) &&
      activeProblem?.key === "number";
    const fileProblem =
      refusedFile && refusedFile.optionName === activeOption?.name
        ? refusedFile.problem
        : null;
    const showsProblem =
      !!activeProblem &&
      (showProblems ||
        hasNoMatches ||
        !(isSearchingNumber || QUIET_PROBLEMS.includes(activeProblem.key)));

    const describeAutocomplete = () => {
      if (!autocomplete.isEnabled) return null;
      if (autocomplete.isError && !autocomplete.isLoading)
        return t("commands.noResponse", {
          name: bot.globalName ?? bot.username
        });
      if (suggestions.length > 0) return null;
      return autocomplete.isLoading ? t("loading") : t("components.empty");
    };
    const autocompleteNotice = describeAutocomplete();

    const showsPopup =
      !!activeOption || (isSearching && (rowCount > 0 || !!search));

    const decorate = ([node, path]: [Node, Path]) =>
      Text.isText(node) && path.every((index) => index === 0)
        ? [
            {
              anchor: { path, offset: 0 },
              focus: { path, offset: prefix.length },
              isCommandName: true
            }
          ]
        : [];

    const renderLeaf = ({ attributes, children, leaf }: RenderLeafProps) =>
      "isCommandName" in leaf ? (
        <CommandName {...attributes}>{children}</CommandName>
      ) : (
        <span {...attributes}>{children}</span>
      );

    const renderElement = ({
      attributes,
      children,
      element
    }: RenderElementProps) => {
      const option =
        element.type === "commandOption" &&
        options.find(({ name }) => name === element.name);
      if (!option) return <div {...attributes}>{children}</div>;

      return (
        <OptionPill
          {...attributes}
          data-command-option
          $isActive={activeOption === option}
          $isInvalid={
            showProblems && !!readOption(option, drafts[option.name]).problem
          }
        >
          <OptionName
            contentEditable={false}
            onMouseDown={(event) => {
              event.preventDefault();
              focusOption(option.name);
            }}
          >
            {getName(option)}
          </OptionName>
          <span contentEditable={false} css={{ display: "flex" }}>
            <OptionValueIcon option={option} draft={drafts[option.name]} />
          </span>
          {isListOption(option) ? (
            <OptionValues>
              {drafts[option.name]?.values?.map((pickedValue, index) => (
                <ValueChip
                  key={`${pickedValue.text}-${index}`}
                  contentEditable={false}
                >
                  {pickedValue.text}
                  <Tooltip content={tCommon("remove")}>
                    <RemoveButton
                      type="button"
                      tabIndex={-1}
                      aria-label={`${tCommon("remove")}: ${pickedValue.text}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        removeOptionValue(editor, option.name, index);
                        focusOption(option.name);
                      }}
                    >
                      <XIcon size={12} />
                    </RemoveButton>
                  </Tooltip>
                </ValueChip>
              ))}
              <OptionValue>{children}</OptionValue>
            </OptionValues>
          ) : (
            <OptionValue>{children}</OptionValue>
          )}
          {!option.required && (
            <Tooltip content={tCommon("remove")}>
              <RemoveButton
                type="button"
                tabIndex={-1}
                contentEditable={false}
                aria-label={`${tCommon("remove")}: ${getName(option)}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  removeOption(editor, option.name);
                  ReactEditor.focus(editor);
                }}
              >
                <XIcon size={12} />
              </RemoveButton>
            </Tooltip>
          )}
        </OptionPill>
      );
    };

    return (
      <div
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
        css={{ flex: 1, minWidth: 0 }}
      >
        <input
          ref={fileInputRef}
          type="file"
          hidden
          onChange={(event) => {
            const option = fileOptionRef.current;
            if (option)
              takeFiles(
                [...(event.target.files ?? [])].map((file) => ({
                  option,
                  file
                }))
              );
            event.target.value = "";
          }}
        />
        {showsPopup && (
          <CommandPopup>
            <Stack
              direction="column"
              flex={1}
              minWidth={0}
              p={2}
              spacing={1}
              overflowY="auto"
            >
              <Stack
                direction="row"
                alignItems="baseline"
                spacing={1.5}
                px={2}
                flexShrink={0}
              >
                <Typography level="body-sm" fontWeight={600}>
                  {(activeOption && getName(activeOption)) ??
                    (missingOptions.some((option) => option.required)
                      ? `/${commandLabel}`
                      : t("commands.optional"))}
                </Typography>
                {activeOption && (
                  <Typography level="body-xs" textColor="secondary">
                    {getDescription(activeOption)}
                  </Typography>
                )}
                {activeOption && isListOption(activeOption) && (
                  <Typography level="body-xs" textColor="muted">
                    {activeValues.length}/{getMaxValues(activeOption)}
                  </Typography>
                )}
              </Stack>
              {(fileProblem || showsProblem) && (
                <Typography
                  role="alert"
                  level="body-xs"
                  textColor={theme.colors.danger}
                  px={2}
                  flexShrink={0}
                >
                  {fileProblem ??
                    (activeProblem && describeProblem(activeProblem))}
                </Typography>
              )}
              {isSearching && rowCount === 0 && (
                <Typography
                  role="status"
                  level="body-xs"
                  textColor="muted"
                  px={2}
                  flexShrink={0}
                >
                  {t("components.empty")}
                </Typography>
              )}
              {autocompleteNotice && (
                <Typography
                  role="status"
                  level="body-xs"
                  textColor="muted"
                  px={2}
                  flexShrink={0}
                >
                  {autocompleteNotice}
                </Typography>
              )}
              {activeOption && hasPicker(activeOption) && (
                <OptionPicker
                  key={activeOption.name}
                  option={activeOption}
                  draft={activeDraft}
                  onChange={(draft) =>
                    setOptionDraft(editor, activeOption.name, draft)
                  }
                  onPick={(draft) => pickDraft(activeOption, draft)}
                  onSubmit={run}
                />
              )}
              {rowCount > 0 && (
                <Stack role="listbox" direction="column">
                  {isSearching
                    ? foundOptions.map((option, index) => (
                        <CommandPopupRow
                          key={option.name}
                          id={`command-option-${option.name}`}
                          isSelected={index === selectedIndex}
                          onHover={() => setSelected(index)}
                          onPick={() => pickRow(index)}
                        >
                          <Typography level="body-sm" fontWeight={600}>
                            {getName(option)}
                          </Typography>
                          <Typography level="body-xs" textColor="secondary">
                            {getDescription(option)}
                          </Typography>
                        </CommandPopupRow>
                      ))
                    : suggestions.map((suggestion, index) => (
                        <CommandPopupRow
                          key={suggestion.id}
                          id={`command-value-${suggestion.id}`}
                          isSelected={index === selectedIndex}
                          onHover={() => setSelected(index)}
                          onPick={() => pickRow(index)}
                        >
                          {suggestion.icon}
                          <Typography
                            level="body-sm"
                            fontWeight={600}
                            textColor={suggestion.color}
                          >
                            {suggestion.label}
                          </Typography>
                          {suggestion.detail && (
                            <Typography level="body-xs" textColor="muted">
                              {suggestion.detail}
                            </Typography>
                          )}
                        </CommandPopupRow>
                      ))}
                </Stack>
              )}
            </Stack>
          </CommandPopup>
        )}

        <Stack direction="row" alignItems="center" spacing={1.5}>
          <UserAvatar user={bot} size="sm" />
          <Slate
            editor={editor}
            initialValue={editor.children}
            onChange={handleEdit}
          >
            <Editable
              aria-label={`/${commandLabel}`}
              autoComplete="off"
              spellCheck={false}
              disableDefaultStyles
              decorate={decorate}
              renderElement={renderElement}
              renderLeaf={renderLeaf}
              onKeyDown={handleKeyDown}
              onDOMBeforeInput={(event) => {
                if (event.inputType !== "insertText" || !event.data) return;
                event.preventDefault();
                editor.insertText(event.data);
                return true;
              }}
              onDrop={(event) => event.preventDefault()}
              onPaste={(event) => {
                if (addFiles([...event.clipboardData.files]))
                  event.preventDefault();
              }}
              onMouseDown={(event) => {
                const target = event.target as Element;
                if (target.closest("[data-slate-leaf], [data-command-option]"))
                  return;
                event.preventDefault();
                focusEnd();
              }}
              css={{
                flex: 1,
                minWidth: 0,
                outline: "none",
                whiteSpace: "pre-wrap",
                overflowWrap: "break-word",
                lineHeight: 2
              }}
            />
          </Slate>
          {missingOptions.length > 0 && (
            <EndButton
              type="button"
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onClick={focusEnd}
            >
              {t("commands.moreOptions", { number: missingOptions.length })}
            </EndButton>
          )}
          <CommandCooldown seconds={cooldownSeconds} />
          <Tooltip content={`${tCommon("cancel")} (Esc)`}>
            <IconButton
              size="sm"
              aria-label={tCommon("cancel")}
              onMouseDown={(event) => event.preventDefault()}
              onClick={onCancel}
            >
              <XIcon size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip content={`${t("commands.send")} (Enter)`}>
            <IconButton
              size="sm"
              aria-label={t("commands.send")}
              disabled={cooldownSeconds > 0}
              onMouseDown={(event) => event.preventDefault()}
              onClick={run}
            >
              <PaperPlaneRightIcon weight="fill" size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      </div>
    );
  }
);
