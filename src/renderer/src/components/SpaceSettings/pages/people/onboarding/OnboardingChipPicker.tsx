import { Tooltip } from "@components/Tooltip";
import type { CSSObject } from "@emotion/react";
import { formatColor } from "@mutualzz/ui-core";
import {
  InputDefault,
  Popover,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { MagnifyingGlassIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";

export interface ChipPickerItem {
  id: string;
  label: ReactNode;
  searchText: string;
  icon?: ReactNode;
  hint?: string;
  header?: boolean;
  groupKey?: string;
  groupLabel?: ReactNode;
  disabledReason?: string | null;
}

interface Props {
  items: ChipPickerItem[];
  selected: string[];
  max: number;
  addLabel: string;
  searchPlaceholder: string;
  emptyLabel: string;
  onChange: (selected: string[]) => void;
}

export const OnboardingChipPicker = ({
  items,
  selected,
  max,
  addLabel,
  searchPlaceholder,
  emptyLabel,
  onChange
}: Props) => {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const chipBackground = formatColor(theme.colors.neutral, {
    format: "hexa",
    alpha: 15
  });
  const chipCss: CSSObject = {
    display: "inline-flex",
    alignItems: "center",
    gap: theme.spacing(1),
    padding: `${theme.spacing(0.75)} ${theme.spacing(1.5)}`,
    borderRadius: 6,
    background: chipBackground,
    fontSize: 13
  };
  const plainButtonCss: CSSObject = {
    display: "inline-flex",
    alignItems: "center",
    margin: 0,
    padding: 0,
    border: "none",
    background: "transparent",
    color: "inherit",
    font: "inherit",
    cursor: "pointer"
  };

  const selectedItems = selected
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is ChipPickerItem => !!item);
  const query = search.trim().toLowerCase();
  const available = items.filter(
    (item) =>
      !selected.includes(item.id) &&
      (!query || item.searchText.toLowerCase().includes(query))
  );

  return (
    <Stack direction="row" alignItems="center" flexWrap="wrap" spacing={1}>
      {selectedItems.map((item) => (
        <span key={item.id} css={chipCss}>
          {item.icon}
          <span>{item.label}</span>
          <button
            type="button"
            aria-label={item.searchText}
            onClick={() =>
              onChange(selected.filter((selectedId) => selectedId !== item.id))
            }
            css={{ ...plainButtonCss, opacity: 0.6, ":hover": { opacity: 1 } }}
          >
            <XIcon size={12} weight="bold" />
          </button>
        </span>
      ))}
      {selected.length < max && (
        <Popover
          placement="bottom"
          align="start"
          isOpen={open}
          onOpenChange={(isOpen) => {
            setOpen(isOpen);
            if (!isOpen) setSearch("");
          }}
          closeOnClickOutside
          surfaceRole="popout"
          elevation={8}
          p={1}
          css={{ width: 260 }}
          trigger={
            <button
              type="button"
              css={{
                ...plainButtonCss,
                ...chipCss,
                background: "transparent",
                border: `1px dashed ${formatColor(theme.colors.neutral, { format: "hexa", alpha: 40 })}`,
                color: theme.typography.colors.secondary
              }}
            >
              <PlusIcon size={12} weight="bold" />
              {addLabel}
            </button>
          }
        >
          <Stack direction="column" spacing={0.75}>
            <InputDefault
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder}
              startDecorator={<MagnifyingGlassIcon />}
            />
            <Stack
              direction="column"
              css={{ maxHeight: 260, overflowY: "auto" }}
            >
              {available.length === 0 ? (
                <Typography level="body-sm" textColor="muted" px={2} py={1.5}>
                  {emptyLabel}
                </Typography>
              ) : (
                available.map((item, index) => {
                  const showGroup =
                    !item.header &&
                    !!item.groupKey &&
                    item.groupKey !== available[index - 1]?.groupKey;
                  const pick = () => {
                    onChange([...selected, item.id]);
                    setOpen(false);
                    setSearch("");
                  };
                  const row = item.header ? (
                    <button
                      type="button"
                      disabled={!!item.disabledReason}
                      onClick={pick}
                      css={{
                        ...plainButtonCss,
                        gap: theme.spacing(1),
                        width: "100%",
                        marginTop: theme.spacing(1),
                        padding: `${theme.spacing(0.75)} ${theme.spacing(2)}`,
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        textAlign: "left",
                        color: theme.typography.colors.muted,
                        ":hover:not(:disabled)": {
                          background: chipBackground,
                          color: theme.typography.colors.primary
                        },
                        ":disabled": { cursor: "not-allowed", opacity: 0.45 }
                      }}
                    >
                      {item.icon}
                      <span
                        css={{
                          flex: 1,
                          minWidth: 0,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {item.label}
                      </span>
                      <PlusIcon size={12} weight="bold" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!!item.disabledReason}
                      onClick={pick}
                      css={{
                        ...plainButtonCss,
                        gap: theme.spacing(1.5),
                        width: "100%",
                        padding: `${theme.spacing(1.25)} ${theme.spacing(2)}`,
                        borderRadius: 6,
                        fontSize: 14,
                        textAlign: "left",
                        color: theme.typography.colors.primary,
                        ":hover:not(:disabled)": { background: chipBackground },
                        ":disabled": { cursor: "not-allowed", opacity: 0.45 }
                      }}
                    >
                      {item.icon}
                      <span
                        css={{
                          flex: 1,
                          minWidth: 0,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap"
                        }}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                  return (
                    <Stack key={item.id} direction="column">
                      {showGroup && (
                        <Typography
                          level="body-xs"
                          fontWeight={700}
                          textColor="muted"
                          textTransform="uppercase"
                          px={2}
                          pt={1.5}
                          pb={0.5}
                        >
                          {item.groupLabel}
                        </Typography>
                      )}
                      {item.disabledReason || item.hint ? (
                        <Tooltip
                          content={item.disabledReason || item.hint}
                          placement="right"
                        >
                          <div>{row}</div>
                        </Tooltip>
                      ) : (
                        row
                      )}
                    </Stack>
                  );
                })
              )}
            </Stack>
          </Stack>
        </Popover>
      )}
    </Stack>
  );
};
