import { AvatarDefaultColorControls } from "@components/Avatar/AvatarEditor/AvatarDefaultColorControls";
import { AvatarDefaultGrid } from "@components/Avatar/AvatarEditor/AvatarDefaultGrid";
import { AvatarEditorWorkspace } from "@components/Avatar/AvatarEditor/AvatarEditorWorkspace";
import { useDefaultAvatar } from "@components/Avatar/useDefaultAvatar";
import { Button } from "@components/Button";
import { Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const AvatarDefaultsStudio = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const defaults = useDefaultAvatar();

  return (
    <AvatarEditorWorkspace
      title={t("profile.methodAvatars")}
      toolbar={
        <AvatarDefaultColorControls defaults={defaults} direction="row" />
      }
      actions={
        <Button
          size="sm"
          color="success"
          loading={defaults.saving}
          disabled={defaults.selectedType === null}
          onClick={defaults.save}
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
        <AvatarDefaultGrid defaults={defaults} />
      </Stack>
    </AvatarEditorWorkspace>
  );
});
