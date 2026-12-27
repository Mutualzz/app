import { spaceGuideQueryKey } from "@components/SpaceGuide/spaceGuide.utils";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { SpaceRulesList } from "@components/SpaceRules/SpaceRulesList";
import { useSpaceRules } from "@components/SpaceRules/spaceRules.utils";
import { keyframes } from "@emotion/react";
import { useAppStore } from "@hooks/useStores";
import { BitField, memberFlags } from "@mutualzz/bitfield";
import type {
  APISpaceGuide,
  APISpaceOnboarding,
  HttpException
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import { Box, Checkbox, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { OnboardingPromptAnswers } from "./OnboardingPromptAnswers";
import {
  clearLiveOnboardingSession,
  type OnboardingSession
} from "./onboardingSession";
import {
  firstOnboardingChannel,
  onboardingQueryKey
} from "./spaceOnboarding.utils";

const CARD_WIDTH = 800;
const CARD_HEIGHT = 640;
const SPLASH_DURATION = 2200;
const SPLASH_ICON_SIZE = 160;

const fadeUp = keyframes`
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

interface Props {
  space: Space;
  onboarding: APISpaceOnboarding;
  session: OnboardingSession;
  preview?: boolean;
  onExitPreview?: () => void;
}

export const SpaceOnboardingFlow = observer(
  ({ space, onboarding, session, preview = false, onExitPreview }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const { t } = useTranslation(["space", "common"]);
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const prompts = onboarding.prompts.filter((prompt) => prompt.inOnboarding);
    const hasRulesStep =
      space.rulesScreeningEnabled &&
      (preview || !!space.members.me?.flags.has("PendingRules"));
    const { data: rulesData } = useSpaceRules(space.id, hasRulesStep);
    const [agreedToRules, setAgreedToRules] = useState(false);
    const totalSteps = prompts.length + (hasRulesStep ? 1 : 0);
    const lastIndex = Math.max(totalSteps - 1, 0);
    const stepIndex = Math.min(session.stepIndex, lastIndex);
    const prompt = prompts[stepIndex];
    const onRulesStep = hasRulesStep && stepIndex === prompts.length;
    const isLast = stepIndex === lastIndex;
    const promptAnswers = prompt ? (session.answers[prompt.id] ?? []) : [];
    const hasAnswer = onRulesStep ? agreedToRules : promptAnswers.length > 0;
    const canContinue = onRulesStep
      ? agreedToRules
      : !prompt || !prompt.required || hasAnswer;
    const [splashVisible, setSplashVisible] = useState(
      () =>
        totalSteps > 0 &&
        session.stepIndex === 0 &&
        Object.keys(session.answers).length === 0
    );

    useEffect(() => {
      if (!splashVisible) return;
      const timer = window.setTimeout(
        () => setSplashVisible(false),
        SPLASH_DURATION
      );
      return () => window.clearTimeout(timer);
    }, [splashVisible]);

    const { mutate: finish, isPending: finishing } = useMutation({
      mutationFn: async () => {
        const updated = await app.rest.put<
          APISpaceOnboarding,
          { optionIds: string[] }
        >(`/spaces/${space.id}/members/@me/onboarding`, {
          optionIds: session.selectedOptionIds
        });
        if (hasRulesStep)
          await app.rest.put(`/spaces/${space.id}/members/@me/screening`, {});
        return updated;
      },
      onSuccess: async (updated) => {
        queryClient.setQueryData(onboardingQueryKey(space.id), updated);
        clearLiveOnboardingSession(space.id);
        const guide = updated.enabled
          ? await queryClient
              .fetchQuery({
                queryKey: spaceGuideQueryKey(space.id),
                queryFn: () =>
                  app.rest.get<APISpaceGuide>(`/spaces/${space.id}/guide`)
              })
              .catch(() => null)
          : null;
        const me = space.members.me;
        if (me) {
          me.flags = BitField.fromBits(
            memberFlags,
            (me.flags.bits | memberFlags.OnboardingCompleted) &
              ~(hasRulesStep ? memberFlags.PendingRules : 0n)
          );
          me.invalidateChannelPermCache();
        }
        if (guide?.enabled) {
          navigate({
            to: "/spaces/$spaceId/guide",
            params: { spaceId: space.id }
          });
          return;
        }
        const channel = firstOnboardingChannel(space, updated);
        if (channel)
          navigate({
            to: "/spaces/$spaceId/$channelId",
            params: { spaceId: space.id, channelId: channel.id }
          });
      },
      onError: (error: HttpException) =>
        toast.error(
          error.errors?.[0]?.message ??
            error.message ??
            t("onboarding.flow.finishFailed")
        )
    });

    const goNext = () => {
      if (!canContinue || finishing) return;
      if (!isLast) {
        session.setStep(stepIndex + 1);
        return;
      }
      if (preview) onExitPreview?.();
      else finish();
    };

    const roleNames = prompt
      ? [
          ...new Set(
            prompt.options
              .filter((option) => promptAnswers.includes(option.id))
              .flatMap((option) => option.roleIds)
          )
        ]
          .map((roleId) => space.roles.get(roleId)?.name)
          .filter((name) => !!name)
          .map((name) => `@${name}`)
      : [];

    const hint = onRulesStep
      ? null
      : roleNames.length === 1
        ? t("onboarding.flow.receiveRole", { role: roleNames[0] })
        : roleNames.length > 1
          ? t("onboarding.flow.receiveRoles", { roles: roleNames.join(", ") })
          : prompt
            ? prompt.singleSelect
              ? t("onboarding.flow.pickOne")
              : t("onboarding.flow.pickMany")
            : null;

    const nextLabel = isLast
      ? `${t("common:finish")} 🎉`
      : hasAnswer || prompt?.required
        ? t("onboarding.flow.next")
        : t("onboarding.flow.skip");

    const bannerUrl = space.guideBannerUrl ?? space.bannerUrl;

    const backdrop =
      space.bannerColor ??
      formatColor(theme.colors.primary, { format: "hexa", alpha: 35 });

    return (
      <Paper
        surfaceRole={theme.backgroundImageUrl ? "content" : undefined}
        elevation={0}
        direction="column"
        flex="1 1 auto"
        height="100%"
        width="100%"
        minWidth={0}
        borderTop="0 !important"
        borderRight="0 !important"
        borderBottom="0 !important"
        borderRadius={0}
      >
        {preview && (
          <Box
            display="grid"
            alignItems="center"
            px={3}
            py={1}
            flexShrink={0}
            css={{
              gridTemplateColumns: "1fr auto 1fr",
              background: formatColor(theme.colors.primary, {
                format: "hexa",
                alpha: 22
              })
            }}
          >
            <Stack direction="row">
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                startDecorator={<ArrowLeftIcon weight="bold" />}
                onClick={() => onExitPreview?.()}
              >
                {t("onboarding.flow.backToSettings")}
              </Button>
            </Stack>
            <Typography level="body-sm" fontWeight={600} textAlign="center">
              {t("onboarding.flow.previewing")}
            </Typography>
          </Box>
        )}

        <Box
          position="relative"
          flex={1}
          minHeight={0}
          overflow="hidden"
          display="flex"
          alignItems="center"
          justifyContent="center"
          p={4}
          css={{ background: backdrop }}
          onClick={splashVisible ? () => setSplashVisible(false) : undefined}
        >
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt=""
              draggable={false}
              css={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: "blur(48px)",
                transform: "scale(1.2)",
                opacity: 0.7,
                pointerEvents: "none"
              }}
            />
          )}

          {splashVisible ? (
            <Stack
              direction="column"
              alignItems="center"
              position="relative"
              spacing={2}
              css={{ animation: `${fadeUp} 500ms ease-out both` }}
            >
              <SpaceIcon space={space} size={SPLASH_ICON_SIZE} shape="circle" />
              <Stack direction="column" alignItems="center" spacing={1} mt={3}>
                <Typography level="body-lg">
                  {t("onboarding.flow.welcome", { name: space.name })}
                </Typography>
                <Typography level="h3" fontWeight="bold" textAlign="center">
                  {t("onboarding.flow.splashTitle")}
                </Typography>
              </Stack>
            </Stack>
          ) : (
            <Paper
              elevation={4}
              direction="column"
              position="relative"
              css={{ animation: `${fadeUp} 400ms ease-out both` }}
              width="100%"
              maxWidth={CARD_WIDTH}
              height="100%"
              maxHeight={CARD_HEIGHT}
              borderRadius={12}
              overflow="hidden"
            >
              <Stack
                direction="column"
                flex={1}
                minHeight={0}
                overflow="auto"
                px={12}
                pt={10}
                pb={4}
                spacing={3}
              >
                {onRulesStep ? (
                  <Stack direction="column" spacing={3}>
                    <Stack direction="column" spacing={0.5}>
                      <Typography level="body-sm" textColor="muted">
                        {t("onboarding.flow.progress", {
                          current: stepIndex + 1,
                          total: totalSteps
                        })}
                      </Typography>
                      <Typography level="h5" fontWeight="bold">
                        {t("rules.stepTitle")}
                      </Typography>
                      <Typography level="body-sm" textColor="secondary">
                        {t("rules.stepBody")}
                      </Typography>
                    </Stack>
                    <SpaceRulesList rules={rulesData?.rules ?? []} />
                    <Checkbox
                      checked={agreedToRules}
                      onChange={(event) =>
                        setAgreedToRules(event.target.checked)
                      }
                      disabled={finishing}
                      label={t("rules.agree")}
                    />
                  </Stack>
                ) : prompt ? (
                  <Stack key={prompt.id} direction="column" spacing={3}>
                    <Stack direction="column" spacing={0.5}>
                      <Typography level="body-sm" textColor="muted">
                        {t("onboarding.flow.progress", {
                          current: stepIndex + 1,
                          total: totalSteps
                        })}
                        {prompt.required && (
                          <>
                            {" · "}
                            <Typography
                              as="span"
                              level="body-sm"
                              color="primary"
                              variant="plain"
                            >
                              {t("onboarding.flow.required")}
                            </Typography>
                          </>
                        )}
                      </Typography>
                      <Typography level="h5" fontWeight="bold">
                        {prompt.title}
                      </Typography>
                    </Stack>
                    <OnboardingPromptAnswers
                      prompt={{
                        ...prompt,
                        options: prompt.options.map((option) => ({
                          ...option,
                          key: option.id
                        }))
                      }}
                      selected={promptAnswers}
                      disabled={finishing}
                      columns={2}
                      onChange={(selected) =>
                        session.setAnswer(prompt.id, selected)
                      }
                    />
                  </Stack>
                ) : (
                  <Stack direction="column" spacing={0.5}>
                    <Typography level="h5" fontWeight="bold">
                      {t("onboarding.flow.welcome", { name: space.name })}
                    </Typography>
                    <Typography
                      level="body-md"
                      textColor="muted"
                      whiteSpace="pre-wrap"
                    >
                      {space.description?.trim() ||
                        t("onboarding.flow.welcomeDescription")}
                    </Typography>
                  </Stack>
                )}
              </Stack>

              <Stack
                direction="row"
                alignItems="center"
                spacing={2}
                px={2.5}
                py={2.5}
                flexShrink={0}
                css={{
                  background: formatColor(theme.colors.neutral, {
                    format: "hexa",
                    alpha: 8
                  })
                }}
              >
                <Stack flex={1} direction="row">
                  {stepIndex > 0 && (
                    <Button
                      variant="outlined"
                      color="neutral"
                      disabled={finishing}
                      startDecorator={<ArrowLeftIcon weight="bold" />}
                      onClick={() => session.setStep(stepIndex - 1)}
                    >
                      {t("common:back")}
                    </Button>
                  )}
                </Stack>
                {hint && (
                  <Typography level="body-xs" textColor="muted">
                    {hint}
                  </Typography>
                )}
                <Button
                  color={hasAnswer ? "primary" : "neutral"}
                  variant={hasAnswer ? "solid" : "outlined"}
                  loading={finishing}
                  disabled={!canContinue || finishing}
                  endDecorator={
                    isLast ? undefined : <ArrowRightIcon weight="bold" />
                  }
                  onClick={goNext}
                >
                  {nextLabel}
                </Button>
              </Stack>
            </Paper>
          )}
        </Box>
      </Paper>
    );
  }
);
