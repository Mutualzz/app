import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useOpenChannel } from "@hooks/useOpenChannel";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import { Stack, Typography } from "@mutualzz/ui-web";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { type KeyboardEvent, useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { QuickSwitcherRow } from "./QuickSwitcherRow";
import {
  getQuickSwitcherSections,
  parseQuickSwitcherQuery,
  type QuickSwitcherResult
} from "./quickSwitcherResults";

export const QUICK_SWITCHER_MODAL_ID = "quick-switcher";

const divider = `1px solid ${mixTransparent(themeColorVar("neutral"), 40)}`;

interface KeyHintProps {
  keys: string;
  label: string;
}

const KeyHint = ({ keys, label }: KeyHintProps) => (
  <Stack direction="row" alignItems="center" spacing={0.75}>
    <kbd
      css={{
        fontFamily: "inherit",
        fontSize: "0.7rem",
        padding: "0.1rem 0.4rem",
        borderRadius: 5,
        color: typographyColorVar("secondary"),
        border: `1px solid ${themeColorVar("neutral")}`
      }}
    >
      {keys}
    </kbd>
    <Typography level="body-xs" textColor="muted">
      {label}
    </Typography>
  </Stack>
);

export const QuickSwitcher = observer(() => {
  const app = useAppStore();
  const openChannel = useOpenChannel();
  const { closeModal } = useModal();
  const { t } = useTranslation("common");
  const { t: tChat } = useTranslation("chat");
  const listId = useId();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const sections = getQuickSwitcherSections(app, query);
  const results = sections.flatMap((section) => section.results);
  const selectedIndex = results.findIndex((result) => result.id === selectedId);
  const activeIndex = Math.max(selectedIndex, 0);
  const activeResult = results.at(activeIndex);
  const optionId = (resultId: string) => `${listId}-option-${resultId}`;

  useEffect(() => {
    const { text, showPeople } = parseQuickSwitcherQuery(query);
    app.searchMutualMembers(showPeople ? text : "");
    return () => app.searchMutualMembers("");
  }, [app, query]);

  useEffect(() => {
    if (!activeResult) return;
    document
      .getElementById(optionId(activeResult.id))
      ?.scrollIntoView({ block: "nearest" });
  }, [activeResult?.id]);

  const choose = async (result: QuickSwitcherResult) => {
    closeModal(QUICK_SWITCHER_MODAL_ID);

    if (result.channel) {
      openChannel(result.channel);
      return;
    }
    if (result.kind !== "user") return;

    try {
      openChannel(await app.channels.openDM(result.user.id));
    } catch (error) {
      toast.error(formatRestError(error, tChat("dm.createFailed")));
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!activeResult || event.nativeEvent.isComposing) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex =
        (activeIndex + direction + results.length) % results.length;
      setSelectedId(results[nextIndex].id);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      void choose(activeResult);
    }
  };

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      borderRadius={16}
      direction="column"
      width="min(600px, 90vw)"
      css={{ overflow: "hidden" }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={2}
        px={3}
        py={2.5}
        css={{ borderBottom: divider }}
      >
        <MagnifyingGlassIcon
          size={20}
          weight="bold"
          color={typographyColorVar("muted")}
        />
        <input
          autoFocus
          value={query}
          placeholder={t("quickSwitcher.placeholder")}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelectedId(null);
          }}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-label={t("quickSwitcher.label")}
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-activedescendant={
            activeResult ? optionId(activeResult.id) : undefined
          }
          css={{
            flex: 1,
            minWidth: 0,
            border: "none",
            outline: "none",
            background: "transparent",
            fontFamily: "inherit",
            fontSize: "1.1rem",
            color: typographyColorVar("primary"),
            "&::placeholder": { color: typographyColorVar("muted") }
          }}
        />
      </Stack>

      <Stack
        id={listId}
        role="listbox"
        aria-label={t("quickSwitcher.label")}
        direction="column"
        spacing={1.5}
        p={1.5}
        css={{ height: "min(420px, 50vh)", overflowY: "auto" }}
      >
        {sections.length === 0 && (
          <Typography
            level="body-sm"
            textColor="muted"
            textAlign="center"
            p={4}
          >
            {t("quickSwitcher.empty")}
          </Typography>
        )}

        {sections.map((section) => (
          <Stack
            key={section.id}
            role="group"
            aria-label={t(`quickSwitcher.sections.${section.id}`)}
            direction="column"
            spacing={0.25}
          >
            <Typography level="label-xs" textColor="muted" px={1.5} py={0.75}>
              {t(`quickSwitcher.sections.${section.id}`)}
            </Typography>
            {section.results.map((result) => (
              <QuickSwitcherRow
                key={result.id}
                id={optionId(result.id)}
                result={result}
                selected={result.id === activeResult?.id}
                onSelect={() => setSelectedId(result.id)}
                onChoose={() => void choose(result)}
              />
            ))}
          </Stack>
        ))}
      </Stack>

      <Stack
        direction="row"
        alignItems="center"
        spacing={2.5}
        px={3}
        py={1.5}
        css={{ borderTop: divider }}
      >
        <KeyHint keys="↑↓" label={t("quickSwitcher.hints.navigate")} />
        <KeyHint keys="↵" label={t("quickSwitcher.hints.open")} />
        <KeyHint keys="@" label={t("quickSwitcher.hints.people")} />
        <KeyHint keys="#" label={t("quickSwitcher.hints.channels")} />
      </Stack>
    </Paper>
  );
});
