import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { observer } from "mobx-react-lite";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Paper } from "@components/Paper";
import { useAppStore } from "@hooks/useStores";
import { Button, Stack, Typography } from "@mutualzz/ui-web";
import { useModal } from "@contexts/Modal.context";
import type { Role } from "@stores/objects/Role";

interface Props {
  role: Role;
}

export const RoleActionConfirm = observer(({ role }: Props) => {
  const { t } = useTranslation("space");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { closeModal } = useModal();

  const { mutate: deleteRole, isPending } = useMutation({
    mutationKey: ["delete-role", role.id],
    mutationFn: async () => role.delete(),
    onSuccess: () => {
      closeModal();
    }
  });

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      padding={5}
      borderRadius={12}
      direction="column"
      width={400}
    >
      <Typography level="h5" fontWeight="bold" marginBottom={2}>
        {t("roles.delete.title")}
      </Typography>
      <Typography mb={2.5}>
        {t("roles.delete.confirm", { name: markdownToPlainText(role.name) })}
      </Typography>
      <Stack spacing={1.25}>
        <Button expand color="neutral" size="lg" onClick={() => closeModal()}>
          {tCommon("cancel")}
        </Button>
        <Button
          color="danger"
          onClick={() => deleteRole()}
          disabled={isPending}
          size="lg"
          expand
        >
          {t("actions.deleteRole")}
        </Button>
      </Stack>
    </Paper>
  );
});
