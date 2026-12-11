import { Button } from "@components/Button";
import {
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import type {
  APISupportTicketDetail,
  SupportTicketCategory
} from "@mutualzz/types";
import { Input, Stack, Textarea, Typography } from "@mutualzz/ui-web";
import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  TICKET_MESSAGE_MAX_LENGTH,
  TICKET_SUBJECT_MAX_LENGTH,
  ticketCategories,
  ticketCategoryIcons
} from "./supportTickets";
import { useCreateTicket } from "./useSupportTickets";

interface Props {
  onCreated: (ticket: APISupportTicketDetail) => void;
}

interface CategoryTileProps {
  category: SupportTicketCategory;
  groupName: string;
  selected: boolean;
  onSelect: (category: SupportTicketCategory) => void;
}

const CategoryTile = ({
  category,
  groupName,
  selected,
  onSelect
}: CategoryTileProps) => {
  const { t } = useTranslation("common");
  const CategoryIcon = ticketCategoryIcons[category];
  const background = selected
    ? mixTransparent(themeColorVar("primary"), 18)
    : mixTransparent(typographyColorVar("primary"), 6);
  const outline = selected
    ? `inset 0 0 0 2px ${themeColorVar("primary")}`
    : `inset 0 0 0 1px ${mixTransparent(typographyColorVar("primary"), 12)}`;

  return (
    <label
      css={(theme) => ({
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: theme.spacing(2.5),
        padding: theme.spacing(3),
        borderRadius: 12,
        cursor: "pointer",
        backgroundColor: background,
        boxShadow: outline,
        transition: "background-color 0.12s ease, box-shadow 0.12s ease",
        "&:hover": {
          backgroundColor: selected
            ? background
            : mixTransparent(typographyColorVar("primary"), 10)
        },
        "&:has(:focus-visible)": {
          outline: `2px solid ${themeColorVar("primary")}`,
          outlineOffset: 2
        }
      })}
    >
      <input
        type="radio"
        name={groupName}
        value={category}
        checked={selected}
        onChange={() => onSelect(category)}
        css={{
          position: "absolute",
          inset: 0,
          margin: 0,
          opacity: 0,
          cursor: "pointer"
        }}
      />
      <span
        aria-hidden
        css={{
          display: "flex",
          flexShrink: 0,
          fontSize: 20,
          color: selected
            ? themeColorVar("primary")
            : typographyColorVar("secondary")
        }}
      >
        <CategoryIcon weight={selected ? "fill" : "regular"} />
      </span>
      <Typography level="body-sm" fontWeight={selected ? 700 : 500}>
        {t(`support.categories.${category}`)}
      </Typography>
    </label>
  );
};

export const NewTicketForm = ({ onCreated }: Props) => {
  const { t } = useTranslation("common");
  const categoryLabelId = useId();
  const subjectId = useId();
  const messageId = useId();
  const [category, setCategory] = useState<SupportTicketCategory>("account");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const { mutate: createTicket, isPending: creating } =
    useCreateTicket(onCreated);

  const canSubmit = !creating && !!subject.trim() && !!message.trim();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    createTicket({
      category,
      subject: subject.trim(),
      message: message.trim()
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      css={(theme) => ({
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: theme.spacing(5),
        padding: theme.spacing(5)
      })}
    >
      <Stack direction="column" flexShrink={0} gap={2}>
        <Typography id={categoryLabelId} level="body-sm" fontWeight={600}>
          {t("support.category")}
        </Typography>
        <div
          role="radiogroup"
          aria-labelledby={categoryLabelId}
          css={(theme) => ({
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
            gap: theme.spacing(2)
          })}
        >
          {ticketCategories.map((value) => (
            <CategoryTile
              key={value}
              category={value}
              groupName={categoryLabelId}
              selected={value === category}
              onSelect={setCategory}
            />
          ))}
        </div>
      </Stack>

      <Stack direction="column" flexShrink={0} gap={2}>
        <label htmlFor={subjectId}>
          <Typography level="body-sm" fontWeight={600}>
            {t("support.subjectPlaceholder")}
          </Typography>
        </label>
        <Input
          id={subjectId}
          fullWidth
          value={subject}
          maxLength={TICKET_SUBJECT_MAX_LENGTH}
          onChange={(event) => setSubject(event.target.value)}
        />
      </Stack>

      <Stack direction="column" flexShrink={0} gap={2}>
        <label htmlFor={messageId}>
          <Typography level="body-sm" fontWeight={600}>
            {t("support.describeIssue")}
          </Typography>
        </label>
        <Textarea
          id={messageId}
          value={message}
          maxLength={TICKET_MESSAGE_MAX_LENGTH}
          minRows={7}
          maxRows={16}
          onChange={(event) => setMessage(event.target.value)}
        />
      </Stack>

      <Button
        type="submit"
        color="primary"
        disabled={!canSubmit}
        css={{ alignSelf: "flex-start", flexShrink: 0 }}
      >
        {creating ? t("report.submitting") : t("support.submitTicket")}
      </Button>
    </form>
  );
};
