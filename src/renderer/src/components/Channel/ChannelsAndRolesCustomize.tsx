import { UserProfilePopout } from "@components/Profile/popout/UserProfilePopout";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { OnboardingPromptAnswers } from "@components/SpaceOnboarding/OnboardingPromptAnswers";
import { onboardingQueryKey } from "@components/SpaceOnboarding/spaceOnboarding.utils";
import { useAppStore } from "@hooks/useStores";
import type {
  APIOnboardingPrompt,
  APISpaceOnboarding,
  HttpException
} from "@mutualzz/types";
import { Box, Stack, Typography } from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  space: Space;
  onboarding: APISpaceOnboarding;
}

export const ChannelsAndRolesCustomize = observer(
  ({ space, onboarding }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("space");
    const queryClient = useQueryClient();
    const queryKey = onboardingQueryKey(space.id);
    const responses = new Set(onboarding.responses);
    const me = space.members.me;

    const pendingAnswersRef = useRef<string[] | null>(null);
    const savingRef = useRef(false);
    const confirmedRef = useRef<APISpaceOnboarding | null>(null);

    const flushAnswers = async () => {
      if (savingRef.current) return;
      savingRef.current = true;
      try {
        while (pendingAnswersRef.current) {
          const optionIds = pendingAnswersRef.current;
          pendingAnswersRef.current = null;
          try {
            confirmedRef.current = await app.rest.put<
              APISpaceOnboarding,
              { optionIds: string[] }
            >(`/spaces/${space.id}/members/@me/onboarding`, { optionIds });
          } catch (error) {
            const httpError = error as HttpException;
            pendingAnswersRef.current = null;
            toast.error(
              httpError.errors?.[0]?.message ??
                httpError.message ??
                t("channelsRoles.saveFailed")
            );
            break;
          }
        }
        if (confirmedRef.current)
          queryClient.setQueryData(queryKey, confirmedRef.current);
      } finally {
        savingRef.current = false;
      }
    };

    const saveAnswers = (optionIds: string[]) => {
      const current = queryClient.getQueryData<APISpaceOnboarding>(queryKey);
      if (!current) return;
      if (!savingRef.current && !pendingAnswersRef.current)
        confirmedRef.current = current;
      queryClient.setQueryData(queryKey, { ...current, responses: optionIds });
      pendingAnswersRef.current = optionIds;
      void flushAnswers();
    };

    const changeAnswer = (prompt: APIOnboardingPrompt, selected: string[]) => {
      const promptOptionIds = new Set(
        prompt.options.map((option) => option.id)
      );
      const answeredBefore = prompt.options.some((option) =>
        responses.has(option.id)
      );
      if (
        prompt.required &&
        prompt.inOnboarding &&
        answeredBefore &&
        selected.length === 0
      )
        return;
      saveAnswers([
        ...onboarding.responses.filter(
          (optionId) => !promptOptionIds.has(optionId)
        ),
        ...selected
      ]);
    };

    return (
      <Stack direction="row" spacing={6} alignItems="flex-start" width="100%">
        <Stack direction="column" spacing={3} flex={1} minWidth={0}>
          <Stack direction="column" spacing={0.5}>
            <Typography level="body-md" fontWeight="bold">
              {t("channelsRoles.questionsTitle")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {t("channelsRoles.questionsDescription")}
            </Typography>
          </Stack>
          {onboarding.prompts.map((prompt) => (
            <SettingsCard key={prompt.id} spacing={2.5}>
              <Typography level="body-md" fontWeight="bold">
                {prompt.title}
                {prompt.required && prompt.inOnboarding && (
                  <Typography
                    as="span"
                    level="body-md"
                    color="danger"
                    variant="plain"
                  >
                    {" *"}
                  </Typography>
                )}
              </Typography>
              <OnboardingPromptAnswers
                prompt={{
                  ...prompt,
                  options: prompt.options.map((option) => ({
                    ...option,
                    key: option.id
                  }))
                }}
                selected={prompt.options
                  .filter((option) => responses.has(option.id))
                  .map((option) => option.id)}
                columns={3}
                onChange={(selected) => changeAnswer(prompt, selected)}
              />
              <Typography level="body-xs" textColor="muted">
                {prompt.singleSelect
                  ? t("onboarding.flow.pickOne")
                  : t("onboarding.flow.pickMany")}
              </Typography>
            </SettingsCard>
          ))}
        </Stack>
        <Stack
          direction="column"
          spacing={2}
          flexShrink={0}
          position="sticky"
          top={0}
        >
          <Stack direction="column" spacing={0.5}>
            <Typography level="body-md" fontWeight="bold">
              {t("channelsRoles.profileTitle")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {t("channelsRoles.profileDescription")}
            </Typography>
          </Stack>
          {app.account && (
            <Box>
              <UserProfilePopout user={app.account} member={me ?? undefined} />
            </Box>
          )}
        </Stack>
      </Stack>
    );
  }
);
