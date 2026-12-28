import { UserAvatar } from "@components/User/UserAvatar";
import type { APIApplicationCommandOption } from "@mutualzz/types";
import { formatColor, styled } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import type { CommandRun } from "@stores/Command.store";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import {
  type FocusEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState
} from "react";
import { useTranslation } from "react-i18next";
import {
  MAX_OPTION_LENGTH,
  type OptionDraft,
  type OptionProblem,
  picksFromList,
  readOption
} from "./commandOptions";
import type { PickedCommand } from "./CommandPicker";
import { CommandPopup, CommandPopupRow } from "./CommandPopup";
import {
  type OptionSuggestion,
  useOptionSuggestions
} from "./useOptionSuggestions";

interface Props extends PickedCommand {
  space: Space | null | undefined;
  onRun: (run: CommandRun) => void;
  onCancel: () => void;
}

const END = Symbol("end");
type ActiveField = string | typeof END | null;

const OptionPill = styled("label")<{ $isActive: boolean; $isInvalid: boolean }>(
  ({ theme, $isActive, $isInvalid }) => ({
    display: "inline-flex",
    alignItems: "stretch",
    maxWidth: "100%",
    borderRadius: 6,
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
  color: theme.typography.colors.secondary,
  background: formatColor(theme.typography.colors.muted, {
    alpha: 18,
    format: "hexa"
  })
}));

const OptionInput = styled("input")(({ theme }) => ({
  fieldSizing: "content",
  minWidth: "3ch",
  maxWidth: "100%",
  padding: `${theme.spacing(0.75)} ${theme.spacing(1.5)}`,
  border: "none",
  outline: "none",
  background: "transparent",
  color: "inherit",
  font: "inherit"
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
  ({ command, bot, space, onRun, onCancel }: Props) => {
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const [drafts, setDrafts] = useState<Record<string, OptionDraft>>({});
    const [addedNames, setAddedNames] = useState<string[]>([]);
    const [activeField, setActiveField] = useState<ActiveField>(null);
    const [selected, setSelected] = useState(0);
    const [showProblems, setShowProblems] = useState(false);
    const [focusRequest, setFocusRequest] = useState<{
      field: string | typeof END;
    }>({
      field: command.options.find((option) => option.required)?.name ?? END
    });
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRefs = useRef(new Map<string, HTMLInputElement>());
    const endRef = useRef<HTMLButtonElement>(null);

    const shownOptions = [
      ...command.options.filter((option) => option.required),
      ...addedNames.flatMap(
        (name) => command.options.find((option) => option.name === name) ?? []
      )
    ];
    const hiddenOptions = command.options.filter(
      (option) => !option.required && !addedNames.includes(option.name)
    );

    const activeOption = shownOptions.find(({ name }) => name === activeField);
    const activeDraft = activeOption && drafts[activeOption.name];
    const isPicked = activeDraft?.value !== undefined;
    const suggestions = useOptionSuggestions(
      activeOption,
      isPicked ? "" : (activeDraft?.text ?? ""),
      space
    );

    const isAtEnd = activeField === END;
    const rowCount = isAtEnd ? hiddenOptions.length : suggestions.length;
    const selectedIndex = Math.min(selected, rowCount - 1);

    useEffect(() => {
      const { field } = focusRequest;
      if (field === END) endRef.current?.focus();
      else inputRefs.current.get(field)?.focus();
    }, [focusRequest]);

    const describeProblem = (problem: OptionProblem) =>
      t(
        `commands.problems.${problem.key}`,
        "value" in problem ? { value: problem.value } : {}
      );

    const activeProblem = activeOption
      ? readOption(activeOption, activeDraft).problem
      : undefined;

    const focusField = (field: string | typeof END) =>
      setFocusRequest({ field });

    const handleFieldFocus = (field: string | typeof END) => {
      setActiveField(field);
      setSelected(field === END || drafts[field]?.value !== undefined ? -1 : 0);
    };

    const handleBlur = (event: FocusEvent) => {
      if (!containerRef.current?.contains(event.relatedTarget))
        setActiveField(null);
    };

    const changeText = (option: APIApplicationCommandOption, text: string) => {
      setDrafts((previous) => ({ ...previous, [option.name]: { text } }));
      setSelected(0);
    };

    const pickSuggestion = (
      option: APIApplicationCommandOption,
      { label, value }: OptionSuggestion
    ) => {
      const nextDrafts = {
        ...drafts,
        [option.name]: { text: label, value }
      };
      setDrafts(nextDrafts);

      const next = shownOptions.find(
        (shown) =>
          shown.name !== option.name &&
          readOption(shown, nextDrafts[shown.name]).value === undefined
      );
      focusField(next?.name ?? END);
    };

    const addOption = (option: APIApplicationCommandOption) => {
      setAddedNames((previous) => [...previous, option.name]);
      focusField(option.name);
    };

    const pickRow = (index: number) => {
      if (isAtEnd) addOption(hiddenOptions[index]);
      else if (activeOption) pickSuggestion(activeOption, suggestions[index]);
    };

    const removeOption = (name: string) => {
      const index = shownOptions.findIndex((option) => option.name === name);
      setAddedNames((previous) => previous.filter((added) => added !== name));
      setDrafts(({ [name]: _removed, ...others }) => others);
      focusField(shownOptions[index - 1]?.name ?? END);
    };

    const run = () => {
      const results = shownOptions.map((option) => ({
        option,
        ...readOption(option, drafts[option.name])
      }));
      const invalid = results.find((result) => result.problem);

      if (invalid) {
        setShowProblems(true);
        focusField(invalid.option.name);
        return;
      }

      onRun({
        command,
        bot,
        options: results.flatMap(({ option, value }) =>
          value === undefined ? [] : { name: option.name, value }
        )
      });
    };

    const handleBackspace = () => {
      if (isAtEnd) {
        const last = shownOptions[shownOptions.length - 1];
        if (last) focusField(last.name);
        else onCancel();
        return true;
      }

      if (!activeOption || activeDraft?.text) return false;

      const index = shownOptions.indexOf(activeOption);
      if (!activeOption.required) removeOption(activeOption.name);
      else if (index > 0) focusField(shownOptions[index - 1].name);
      else onCancel();
      return true;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.nativeEvent.isComposing) return;

      const canPick = selectedIndex >= 0 && rowCount > 0;

      if (event.key === "Escape") onCancel();
      else if (event.key === "Enter" && canPick) pickRow(selectedIndex);
      else if (event.key === "Enter") run();
      else if (event.key === "Tab" && !event.shiftKey && canPick) {
        if (!isAtEnd && !activeOption?.required && !activeDraft?.text) return;
        pickRow(selectedIndex);
      } else if (event.key === "ArrowDown" && rowCount > 0)
        setSelected((selectedIndex + 1) % rowCount);
      else if (event.key === "ArrowUp" && rowCount > 0)
        setSelected(selectedIndex <= 0 ? rowCount - 1 : selectedIndex - 1);
      else if (event.key !== "Backspace" || !handleBackspace()) return;

      event.preventDefault();
      event.stopPropagation();
    };

    const hasNoMatches =
      !!activeOption &&
      picksFromList(activeOption) &&
      !!activeDraft?.text.trim() &&
      suggestions.length === 0;

    const showsPopup = !!activeOption || (isAtEnd && hiddenOptions.length > 0);

    return (
      <div
        ref={containerRef}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        css={{ flex: 1, minWidth: 0 }}
      >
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
                  {activeOption ? activeOption.name : t("commands.optional")}
                </Typography>
                {activeOption && (
                  <Typography level="body-xs" textColor="secondary">
                    {activeOption.description}
                  </Typography>
                )}
              </Stack>
              {activeProblem &&
                (showProblems || activeProblem.key !== "required") &&
                (hasNoMatches ||
                  showProblems ||
                  activeProblem.key !== "choose") && (
                  <Typography
                    role="alert"
                    level="body-xs"
                    textColor={theme.colors.danger}
                    px={2}
                    flexShrink={0}
                  >
                    {describeProblem(activeProblem)}
                  </Typography>
                )}
              {rowCount > 0 && (
                <Stack role="listbox" direction="column">
                  {isAtEnd
                    ? hiddenOptions.map((option, index) => (
                        <CommandPopupRow
                          key={option.name}
                          id={`command-option-${option.name}`}
                          isSelected={index === selectedIndex}
                          onHover={() => setSelected(index)}
                          onPick={() => pickRow(index)}
                        >
                          <Typography level="body-sm" fontWeight={600}>
                            {option.name}
                          </Typography>
                          <Typography level="body-xs" textColor="secondary">
                            {option.description}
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

        <Stack
          direction="row"
          alignItems="center"
          flexWrap="wrap"
          spacing={1.5}
          minWidth={0}
          onMouseDown={(event) => {
            if (event.target !== event.currentTarget) return;
            event.preventDefault();
            focusField(END);
          }}
        >
          <UserAvatar user={bot} size="sm" />
          <Typography fontWeight={600} css={{ color: theme.colors.primary }}>
            /{command.name}
          </Typography>
          {shownOptions.map((option) => (
            <OptionPill
              key={option.name}
              $isActive={activeField === option.name}
              $isInvalid={
                showProblems &&
                !!readOption(option, drafts[option.name]).problem
              }
            >
              <OptionName>{option.name}</OptionName>
              <OptionInput
                ref={(element: HTMLInputElement | null) => {
                  if (element) inputRefs.current.set(option.name, element);
                  else inputRefs.current.delete(option.name);
                }}
                size={Math.max(3, drafts[option.name]?.text.length ?? 0)}
                value={drafts[option.name]?.text ?? ""}
                maxLength={MAX_OPTION_LENGTH}
                autoComplete="off"
                aria-label={option.name}
                aria-description={option.description}
                aria-required={option.required}
                onFocus={() => handleFieldFocus(option.name)}
                onChange={(event) => changeText(option, event.target.value)}
              />
            </OptionPill>
          ))}
          <EndButton
            ref={endRef}
            type="button"
            aria-label={
              hiddenOptions.length > 0
                ? t("commands.optional")
                : `/${command.name}`
            }
            onFocus={() => handleFieldFocus(END)}
            onClick={() => hiddenOptions.length === 0 && run()}
          >
            {hiddenOptions.length > 0
              ? t("commands.moreOptions", { number: hiddenOptions.length })
              : "↵"}
          </EndButton>
        </Stack>
      </div>
    );
  }
);
