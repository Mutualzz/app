import { AvatarEditorWorkspace } from "@components/Avatar/AvatarEditor/AvatarEditorWorkspace";
import { AvatarPreviousGrid } from "@components/Avatar/AvatarEditor/AvatarPreviousGrid";
import { usePreviousAvatar } from "@components/Avatar/usePreviousAvatar";
import { Button } from "@components/Button";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AvatarPreviousStudio = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const previous = usePreviousAvatar();

  return (
    <AvatarEditorWorkspace
      title={t("profile.methodPrevious")}
      toolbar={
        <Typography
          level="body-xs"
          textColor="muted"
          css={{ whiteSpace: "nowrap" }}
        >
          {t("profile.avatar.presets.previousAutoSaveHint")}
        </Typography>
      }
      actions={
        <Button
          size="sm"
          color="success"
          loading={previous.saving}
          disabled={previous.selectedAvatar === null || previous.deleting}
          onClick={previous.save}
        >
          {tCommon("save")}
        </Button>
      }
    >
      <Stack
        width="100%"
        height="100%"
        alignItems="center"
        justifyContent="center"
        p={2}
        overflow="auto"
      >
        <AvatarPreviousGrid previous={previous} />
      </Stack>
    </AvatarEditorWorkspace>
  );
});
