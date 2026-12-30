import { CommandPopupRow } from "@components/Commands/CommandPopup";
import type { OptionSuggestion } from "@components/Commands/useOptionSuggestions";
import { type APIMenuSettings, ComponentType } from "@mutualzz/types";
import { IconSlot, Input, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { CheckIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { type KeyboardEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMenuOptions } from "./useMenuOptions";

interface Props {
  menu: APIMenuSettings;
  channel: Channel | null | undefined;
  pickedIds: string[];
  label: string;
  onPick: (option: OptionSuggestion) => void;
}

export const MenuOptionList = observer(
  ({ menu, channel, pickedIds, label, onPick }: Props) => {
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const listId = useId();
    const [text, setText] = useState("");
    const [activeIndex, setActiveIndex] = useState(0);
    const options = useMenuOptions(menu, text, channel);
    const selectedIndex = Math.min(activeIndex, options.length - 1);
    const { minValues, maxValues } = menu;
    const isMultiple = maxValues > 1;
    const isSearchable = menu.type !== ComponentType.StringMenu;
    const activeId =
      selectedIndex >= 0 ? `${listId}-${options[selectedIndex].id}` : undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") event.stopPropagation();
      if (options.length === 0 || event.nativeEvent.isComposing) return;

      if (event.key === "ArrowDown")
        setActiveIndex((selectedIndex + 1) % options.length);
      else if (event.key === "ArrowUp")
        setActiveIndex((selectedIndex - 1 + options.length) % options.length);
      else if (event.key === "Enter" || (event.key === " " && !isSearchable))
        onPick(options[selectedIndex]);
      else return;

      event.preventDefault();
    };

    return (
      <Stack
        direction="column"
        flex={1}
        minWidth={0}
        spacing={1.5}
        onKeyDown={handleKeyDown}
      >
        {isSearchable && (
          <Input
            data-autofocus
            size="sm"
            fullWidth
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-label={t("components.search")}
            placeholder={t("components.search")}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setActiveIndex(0);
            }}
          />
        )}
        {isMultiple && (
          <Typography level="body-xs" textColor="muted" px={2}>
            {minValues === maxValues
              ? t("components.pickExactly", { number: maxValues })
              : t("components.pickBetween", { min: minValues, max: maxValues })}
          </Typography>
        )}
        <Stack
          id={listId}
          role="listbox"
          aria-label={label}
          aria-multiselectable={isMultiple}
          aria-activedescendant={isSearchable ? undefined : activeId}
          tabIndex={isSearchable ? undefined : 0}
          {...(!isSearchable && { "data-autofocus": true })}
          direction="column"
          maxHeight={280}
          css={{ overflowY: "auto", outline: "none" }}
        >
          {options.map((option, index) => (
            <CommandPopupRow
              key={option.id}
              id={`${listId}-${option.id}`}
              isSelected={index === selectedIndex}
              onHover={() => setActiveIndex(index)}
              onPick={() => onPick(option)}
            >
              {option.icon}
              <Stack direction="column" flex={1} minWidth={0}>
                <Typography
                  level="body-sm"
                  fontWeight={600}
                  textColor={option.color}
                >
                  {option.label}
                </Typography>
                {option.detail && (
                  <Typography level="body-xs" textColor="muted">
                    {option.detail}
                  </Typography>
                )}
              </Stack>
              {pickedIds.includes(option.id) && (
                <IconSlot size={14} css={{ color: theme.colors.primary }}>
                  <CheckIcon weight="bold" />
                </IconSlot>
              )}
            </CommandPopupRow>
          ))}
          {options.length === 0 && (
            <Typography
              level="body-sm"
              textColor="muted"
              textAlign="center"
              py={3}
            >
              {t("components.empty")}
            </Typography>
          )}
        </Stack>
      </Stack>
    );
  }
);
