import { Button } from "@components/Button";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { useAppStore } from "@hooks/useStores";
import type { APIDiscoverableSpace, APISpaceMember } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  space: APIDiscoverableSpace;
}

export const SuggestedSpaceRow = ({ space }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");

  const {
    mutate: join,
    isPending,
    isSuccess
  } = useMutation({
    mutationKey: ["onboarding-join", space.id],
    mutationFn: () =>
      app.rest.put<APISpaceMember>(`/spaces/${space.id}/members`, {
        discovery: true
      }),
    onSuccess: () => app.setOnboardingSpace(space.id),
    onError: (exception) => toast.error(exception.message)
  });

  return (
    <Stack direction="row" alignItems="center" spacing={3}>
      <SpaceIcon space={space} size={36} />
      <Stack direction="column" minWidth={0} flex={1}>
        <Typography fontWeight={600}>{space.name}</Typography>
        <Typography level="body-xs" textColor="muted">
          {t("explore.onlineCount", { count: space.onlineCount })}
          {" · "}
          {t("roles.memberCount", { count: space.memberCount })}
        </Typography>
      </Stack>
      <Button
        variant="outlined"
        size="sm"
        disabled={isPending || isSuccess}
        onClick={() => join()}
      >
        {t("explore.join")}
      </Button>
    </Stack>
  );
};
