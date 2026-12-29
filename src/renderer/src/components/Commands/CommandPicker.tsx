import { Tooltip } from "@components/Tooltip";
import { UserAvatar } from "@components/User/UserAvatar";
import type { APIApplicationCommand, APIUser } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import { observer } from "mobx-react-lite";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CommandCooldown } from "./CommandCooldown";
import { CommandPopup, CommandPopupRow } from "./CommandPopup";
import { getName } from "./commandNames";
import { listPickable, matchesName, type PickedCommand } from "./pickedCommand";
import { useCommandCooldown } from "./useCommandCooldown";

const MAX_ROWS_PER_BOT = 100;

interface Props {
  channel: Channel | null | undefined;
  search: string;
  commands: APIApplicationCommand[];
  bots: APIUser[];
  isLoading: boolean;
  composerRef: RefObject<HTMLElement | null>;
  onPick: (picked: PickedCommand) => void;
  onClose: () => void;
}

const getBotName = (bot: APIUser) => bot.globalName ?? bot.username;

const RowCooldown = observer(
  ({
    channel,
    command
  }: Pick<Props, "channel"> & Pick<PickedCommand, "command">) => (
    <CommandCooldown seconds={useCommandCooldown(channel, command)} />
  )
);

export const CommandPicker = ({
  channel,
  search,
  commands,
  bots,
  isLoading,
  composerRef,
  onPick,
  onClose
}: Props) => {
  const { t } = useTranslation("chat");
  const [selected, setSelected] = useState(0);
  const sectionRefs = useRef(new Map<string, HTMLDivElement>());

  const sections = useMemo(() => {
    const query = search.toLowerCase();
    const getRank = (picked: PickedCommand) =>
      matchesName(picked, (name) => name.startsWith(query)) ? 0 : 1;

    return bots
      .map((bot) => ({
        bot,
        commands: commands
          .filter((command) => command.applicationId === bot.id)
          .flatMap((command) => listPickable(command, bot))
          .filter((picked) =>
            matchesName(picked, (name) => name.includes(query))
          )
          .sort((first, second) => getRank(first) - getRank(second))
          .slice(0, MAX_ROWS_PER_BOT)
      }))
      .filter((section) => section.commands.length > 0)
      .sort(
        (first, second) =>
          getRank(first.commands[0]) - getRank(second.commands[0])
      );
  }, [search, commands, bots]);

  const items = useMemo<PickedCommand[]>(
    () => sections.flatMap((section) => section.commands),
    [sections]
  );
  const selectedIndex = Math.min(selected, items.length - 1);

  useEffect(() => {
    setSelected(0);
  }, [search]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.isComposing ||
        !composerRef.current?.contains(event.target as Node)
      )
        return;

      const consume = () => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      const isPickKey =
        (event.key === "Enter" && !event.shiftKey) || event.key === "Tab";

      if (items.length === 0) {
        if (isLoading && isPickKey) consume();
        return;
      }

      if (event.key === "ArrowDown") {
        consume();
        setSelected((selectedIndex + 1) % items.length);
      } else if (event.key === "ArrowUp") {
        consume();
        setSelected((selectedIndex - 1 + items.length) % items.length);
      } else if (isPickKey) {
        consume();
        onPick(items[selectedIndex]);
      } else if (event.key === "Escape") {
        consume();
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [items, selectedIndex, isLoading, composerRef, onPick, onClose]);

  if (items.length === 0) return null;

  return (
    <CommandPopup>
      {sections.length > 1 && (
        <Stack
          direction="column"
          alignItems="center"
          spacing={1.5}
          p={2}
          flexShrink={0}
          overflowY="auto"
        >
          {sections.map(({ bot }) => (
            <Tooltip key={bot.id} content={getBotName(bot)} placement="right">
              <button
                type="button"
                tabIndex={-1}
                aria-label={getBotName(bot)}
                onClick={() =>
                  sectionRefs.current
                    .get(bot.id)
                    ?.scrollIntoView({ block: "start" })
                }
                css={{
                  display: "flex",
                  padding: 0,
                  border: "none",
                  background: "none",
                  cursor: "pointer"
                }}
              >
                <UserAvatar user={bot} size="md" />
              </button>
            </Tooltip>
          ))}
        </Stack>
      )}
      <Stack
        role="listbox"
        aria-label={t("commands.title")}
        direction="column"
        flex={1}
        minWidth={0}
        p={2}
        spacing={2}
        overflowY="auto"
      >
        {sections.map((section) => (
          <Stack
            key={section.bot.id}
            ref={(element: HTMLDivElement | null) => {
              if (element) sectionRefs.current.set(section.bot.id, element);
              else sectionRefs.current.delete(section.bot.id);
            }}
            direction="column"
            flexShrink={0}
          >
            <Stack
              direction="row"
              alignItems="center"
              spacing={1}
              px={2}
              pb={1}
            >
              <UserAvatar user={section.bot} size="sm" />
              <Typography level="body-xs" fontWeight={700} textColor="muted">
                {getBotName(section.bot)}
              </Typography>
            </Stack>
            {section.commands.map((picked) => {
              const index = items.indexOf(picked);
              const key = `${picked.command.id}-${picked.fullName}`;

              return (
                <CommandPopupRow
                  key={key}
                  id={`command-${key.replaceAll(" ", "-")}`}
                  isSelected={index === selectedIndex}
                  onHover={() => setSelected(index)}
                  onPick={() => onPick(picked)}
                >
                  <Stack direction="column" flex={1} minWidth={0}>
                    <Stack
                      direction="row"
                      alignItems="baseline"
                      spacing={1.5}
                      minWidth={0}
                    >
                      <Typography level="body-sm" fontWeight={600}>
                        /{picked.label}
                      </Typography>
                      <Typography
                        level="body-xs"
                        textColor="muted"
                        overflow="hidden"
                        textOverflow="ellipsis"
                        whiteSpace="nowrap"
                      >
                        {picked.options
                          .filter((option) => option.required)
                          .map(getName)
                          .join("  ")}
                      </Typography>
                    </Stack>
                    <Typography
                      level="body-xs"
                      textColor="secondary"
                      overflow="hidden"
                      textOverflow="ellipsis"
                      whiteSpace="nowrap"
                    >
                      {picked.description}
                    </Typography>
                  </Stack>
                  <RowCooldown channel={channel} command={picked.command} />
                  <Typography
                    level="body-xs"
                    textColor="muted"
                    whiteSpace="nowrap"
                  >
                    {getBotName(section.bot)}
                  </Typography>
                </CommandPopupRow>
              );
            })}
          </Stack>
        ))}
      </Stack>
    </CommandPopup>
  );
};
