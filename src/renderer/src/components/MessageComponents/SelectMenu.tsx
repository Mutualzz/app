import type { OptionSuggestion } from "@components/Commands/useOptionSuggestions";
import type { APIMenuSettings } from "@mutualzz/types";
import { Button, Popover, useTheme } from "@mutualzz/ui-web";
import { CaretDownIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MenuOptionList } from "./MenuOptionList";
import { findMenuOptions } from "./useMenuOptions";

export const MENU_WIDTH = 320;

interface Props {
  menu: APIMenuSettings;
  channel: Channel | null | undefined;
  label?: string;
  fullWidth?: boolean;
  canBeEmpty?: boolean;
  disabled?: boolean;
  loading?: boolean;
  onPick: (values: string[]) => Promise<boolean> | void;
}

const hasSameValues = (first: string[], second: string[]) =>
  first.length === second.length &&
  first.every((value) => second.includes(value));

export const SelectMenu = observer(
  ({
    menu,
    channel,
    label,
    fullWidth,
    canBeEmpty = menu.minValues === 0,
    disabled,
    loading,
    onPick
  }: Props) => {
    const { t } = useTranslation("chat");
    const { theme } = useTheme();
    const [isOpen, setIsOpen] = useState(false);
    const [picked, setPicked] = useState(menu.defaultValues);
    const [draft, setDraft] = useState<string[]>([]);
    const isMultiple = menu.maxValues > 1;

    const submit = async (values: string[]) => {
      setIsOpen(false);
      const isEnough =
        values.length === 0 ? canBeEmpty : values.length >= menu.minValues;
      if (!isEnough || hasSameValues(values, picked)) return;

      const previous = picked;
      setPicked(values);
      if ((await onPick(values)) === false) setPicked(previous);
    };

    const changeOpen = (nextOpen: boolean) => {
      if (nextOpen === isOpen) return;
      if (nextOpen) {
        setDraft(findMenuOptions(menu, channel, picked).map(({ id }) => id));
        setIsOpen(true);
      } else if (isMultiple) void submit(draft);
      else setIsOpen(false);
    };

    const pickOption = ({ id }: OptionSuggestion) => {
      const isPicked = draft.includes(id);

      if (!isMultiple) {
        void submit(isPicked && canBeEmpty ? [] : [id]);
        return;
      }
      if (isPicked) setDraft(draft.filter((value) => value !== id));
      else if (draft.length < menu.maxValues) setDraft([...draft, id]);
    };

    const shown = findMenuOptions(
      menu,
      channel,
      isOpen && isMultiple ? draft : picked
    );
    const placeholder = menu.placeholder ?? t("components.placeholder");
    const accessibleLabel = label ?? placeholder;
    const [firstShown] = shown;

    return (
      <Popover
        isOpen={isOpen}
        onOpenChange={changeOpen}
        align="start"
        p={2}
        width={MENU_WIDTH}
        surfaceRole="popout"
        elevation={8}
        css={{ borderRadius: 8 }}
        fullWidth={fullWidth}
        triggerCss={{ maxWidth: "100%" }}
        trigger={
          <Button
            type="button"
            size="sm"
            variant="outlined"
            color="neutral"
            textColor={
              shown.length > 0 ? theme.typography.colors.primary : undefined
            }
            horizontalAlign="left"
            aria-label={accessibleLabel}
            loading={loading}
            disabled={disabled}
            startDecorator={shown.length === 1 ? firstShown.icon : undefined}
            endDecorator={<CaretDownIcon weight="bold" />}
            css={{ width: fullWidth ? "100%" : MENU_WIDTH, maxWidth: "100%" }}
          >
            <span
              css={{
                flex: 1,
                minWidth: 0,
                textAlign: "left",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap"
              }}
            >
              {shown.map((option) => option.label).join(", ") || placeholder}
            </span>
          </Button>
        }
      >
        <MenuOptionList
          menu={menu}
          channel={channel}
          pickedIds={draft}
          label={accessibleLabel}
          onPick={pickOption}
        />
      </Popover>
    );
  }
);
