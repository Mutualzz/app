import type { AvatarDrawState } from "@components/Avatar/useAvatarDraw";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { Button, Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import { TrashIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  draw: AvatarDrawState;
  compact?: boolean;
  inline?: boolean;
}

export const AvatarDrawDraftPicker = observer(
  ({ draw, compact = false, inline = false }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const draftCount = app.drafts.avatars.size;
    const controlSize = compact || inline ? "sm" : "md";

    const select = (
      <Select
        disabled={draftCount === 0 || draw.saving}
        placeholder={
          draftCount > 0
            ? t("profile.avatar.draw.draftsPlaceholder", {
                count: draftCount
              })
            : t("profile.avatar.draw.noSavedDrafts")
        }
        onValueChange={(value) => draw.loadDraft(value.toString())}
        value=""
        size={controlSize}
        css={inline ? { width: 200 } : undefined}
      >
        {Array.from(app.drafts.avatars.values()).map((draft) => (
          <Option variant="plain" key={draft.id} value={draft.id}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={1}
            >
              <Typography level="body-sm">{draft.id}</Typography>
              <img
                src={`data:image/svg+xml;utf8,${encodeURIComponent(draft.image)}`}
                alt={`Avatar ${draft.id}`}
                css={{ width: 40, height: 40, maxWidth: 40, maxHeight: 40 }}
              />
            </Stack>
          </Option>
        ))}
      </Select>
    );

    if (inline)
      return (
        <Stack direction="row" alignItems="center" spacing={0.5}>
          {select}
          {draw.selectedDraftId !== null && (
            <Tooltip content={t("profile.avatar.draw.deleteDraft")}>
              <IconButton
                size="sm"
                variant="plain"
                color="danger"
                onClick={draw.deleteSelectedDraft}
                aria-label={t("profile.avatar.draw.deleteDraft")}
              >
                <TrashIcon />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      );

    return (
      <Stack direction="column" spacing={1} width="100%">
        <Typography level="body-xs" fontWeight={600}>
          {t("profile.avatar.draw.savedDrafts")}
        </Typography>
        {select}
        {draw.selectedDraftId !== null && (
          <Button
            color="danger"
            variant="outlined"
            size={controlSize}
            onClick={draw.deleteSelectedDraft}
          >
            {t("profile.avatar.draw.deleteDraft")}
          </Button>
        )}
      </Stack>
    );
  }
);
