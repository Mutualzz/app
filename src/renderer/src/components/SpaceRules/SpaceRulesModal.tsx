import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { HttpException } from "@mutualzz/types";
import {
  Button,
  Checkbox,
  CircularProgress,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { SpaceRulesList } from "./SpaceRulesList";
import { useAcceptSpaceRules, useSpaceRules } from "./spaceRules.utils";

interface Props {
  space: Space;
}

export const SpaceRulesModal = observer(({ space }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation(["space", "common"]);
  const [agreed, setAgreed] = useState(false);
  const { data, isLoading } = useSpaceRules(space.id);
  const { mutate: accept, isPending: accepting } = useAcceptSpaceRules(space);
  const pending = !!space.members.me?.flags.has("PendingRules");

  const submit = () =>
    accept(undefined, {
      onSuccess: () => {
        toast.success(t("rules.accepted"));
        closeModal();
      },
      onError: (error) =>
        toast.error((error as HttpException).message || t("rules.acceptFailed"))
    });

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      spacing={4}
      width={520}
      maxWidth="100%"
      maxHeight="80vh"
    >
      <Stack direction="column" spacing={1}>
        <Typography level="h5" fontWeight="bold">
          {pending ? t("rules.modalTitle") : t("rules.title")}
        </Typography>
        <Typography level="body-sm" textColor="secondary">
          {pending
            ? t("rules.modalBody", { name: space.name })
            : t("rules.acceptedBody", { name: space.name })}
        </Typography>
      </Stack>

      <Stack direction="column" flex={1} minHeight={0} overflow="auto">
        {isLoading ? (
          <Stack justifyContent="center" py={4}>
            <CircularProgress size="sm" />
          </Stack>
        ) : (
          <SpaceRulesList rules={data?.rules ?? []} />
        )}
      </Stack>

      {pending ? (
        <>
          <Checkbox
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            disabled={accepting}
            label={t("rules.agree")}
          />

          <Stack direction="row" spacing={1.25}>
            <Button
              color="neutral"
              expand
              disabled={accepting}
              onClick={() => closeModal()}
            >
              {t("common:cancel")}
            </Button>
            <Button
              color="primary"
              expand
              loading={accepting}
              disabled={!agreed || accepting || isLoading}
              onClick={submit}
            >
              {t("rules.submit")}
            </Button>
          </Stack>
        </>
      ) : (
        <Button color="neutral" expand onClick={() => closeModal()}>
          {t("common:close")}
        </Button>
      )}
    </Paper>
  );
});
