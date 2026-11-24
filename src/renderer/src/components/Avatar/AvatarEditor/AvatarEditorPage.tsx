import { AvatarDrawStudio } from "@components/Avatar/AvatarEditor/AvatarDrawStudio";
import { AvatarEditorRail } from "@components/Avatar/AvatarEditor/AvatarEditorRail";
import { AvatarDefaultsStudio } from "@components/Avatar/AvatarEditor/AvatarDefaultsStudio";
import { AvatarPreviousStudio } from "@components/Avatar/AvatarEditor/AvatarPreviousStudio";
import { AvatarUploadStudio } from "@components/Avatar/AvatarEditor/AvatarUploadStudio";
import { AvatarPreviewPanel } from "@components/Avatar/AvatarPreviewPanel";
import type { AvatarEditorMethod } from "@components/Avatar/avatarEditor.types";
import { Button } from "@components/Button";
import { ProfileLayout } from "@components/Profile/viewer/ProfileLayout";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { navigateToResumeRoute } from "@utils/index";

export const AvatarEditorPage = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const account = app.account;
  const navigate = useNavigate();
  const { method: searchMethod } = useSearch({
    from: "/_authenticated/avatar"
  });
  const method = searchMethod;

  const setMethod = (nextMethod: AvatarEditorMethod) => {
    navigate({ to: "/avatar", search: { method: nextMethod }, replace: true });
  };

  const { mutate: removeAvatar, isPending: removing } = useMutation({
    mutationKey: ["delete-avatar", account?.id],
    mutationFn: () => app.rest.patch("@me", { avatar: null }),
    onSuccess: () => toast.success(t("profile.avatarRemoved")),
    onError: () => toast.error(t("profile.failedRemoveAvatar"))
  });

  if (!account) return null;

  const titleBarActions = (
    <Stack direction="row" spacing={1}>
      <Button
        color="neutral"
        size="sm"
        onClick={() => navigateToResumeRoute(app, navigate, false)}
      >
        {t("profile.done")}
      </Button>
      <Button
        color="danger"
        size="sm"
        loading={removing}
        disabled={!account.avatar}
        onClick={() => removeAvatar()}
      >
        {t("profile.remove")}
      </Button>
    </Stack>
  );

  return (
    <ProfileLayout
      title={t("account.editAvatar")}
      actions={titleBarActions}
      backLabel={t("profile.close")}
      onBack={() => navigateToResumeRoute(app, navigate)}
    >
      <Stack
        direction="row"
        spacing={1}
        width="100%"
        height="100%"
        p={1}
        minHeight={0}
        minWidth={0}
        overflow="hidden"
      >
        <AvatarEditorRail method={method} onMethodChange={setMethod} />
        {method === "upload" && <AvatarUploadStudio />}
        {method === "draw" && <AvatarDrawStudio />}
        {method === "avatars" && <AvatarDefaultsStudio />}
        {method === "previous" && <AvatarPreviousStudio />}
        <AvatarPreviewPanel />
      </Stack>
    </ProfileLayout>
  );
});
