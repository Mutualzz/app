import { Button } from "@components/Button";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { DashedAddButton } from "@components/SpaceSettings/pages/people/onboarding/DashedAddButton";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import {
  type APIAutoModRule,
  AUTOMOD_RULE_LIMITS,
  AutoModActionType,
  AutoModTriggerType
} from "@mutualzz/types";
import {
  CircularProgress,
  Divider,
  Stack,
  Switch,
  Typography
} from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { AutoModRuleEditor } from "./AutoModRuleEditor";
import {
  AUTOMOD_EDITOR_MODAL_ID,
  AUTOMOD_RULES_QUERY_KEY,
  ruleActionTypes,
  SINGLE_RULE_TYPES,
  TRIGGER_TYPE_KEYS
} from "./automod.utils";

interface Props {
  space: Space;
}

const ACTION_SUMMARY_KEYS: Record<AutoModActionType, string> = {
  [AutoModActionType.BlockMessage]: "automod.actionSummary.block",
  [AutoModActionType.SendAlertMessage]: "automod.actionSummary.alert",
  [AutoModActionType.Timeout]: "automod.actionSummary.timeout"
};

export const SpaceAutoModSettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { openModal } = useModal();
  const queryClient = useQueryClient();
  const queryKey = AUTOMOD_RULES_QUERY_KEY(space.id);

  const {
    data: rules,
    isLoading,
    isError
  } = useQuery({
    queryKey,
    queryFn: () =>
      app.rest.get<APIAutoModRule[]>(`/spaces/${space.id}/automod/rules`)
  });

  const { mutate: toggleRule, variables: togglingRule } = useMutation({
    mutationFn: ({
      rule,
      enabled
    }: {
      rule: APIAutoModRule;
      enabled: boolean;
    }) =>
      app.rest.patch<APIAutoModRule, { enabled: boolean }>(
        `/spaces/${space.id}/automod/rules/${rule.id}`,
        { enabled }
      ),
    onSuccess: (updated) =>
      queryClient.setQueryData<APIAutoModRule[]>(queryKey, (current) =>
        current?.map((rule) => (rule.id === updated.id ? updated : rule))
      ),
    onError: (error) =>
      toast.error(formatRestError(error, t("profile.genericError")))
  });

  const openEditor = (
    triggerType: AutoModTriggerType,
    rule: APIAutoModRule | null
  ) =>
    openModal(
      AUTOMOD_EDITOR_MODAL_ID,
      <AutoModRuleEditor space={space} triggerType={triggerType} rule={rule} />
    );

  const summary = (rule: APIAutoModRule) =>
    ruleActionTypes(rule)
      .map((type) =>
        t(ACTION_SUMMARY_KEYS[type] as "automod.actionSummary.block")
      )
      .join(" · ");

  const ruleControls = (
    rule: APIAutoModRule,
    triggerType: AutoModTriggerType
  ) => (
    <Stack direction="row" alignItems="center" spacing={1.5} flexShrink={0}>
      <Switch
        checked={rule.enabled}
        disabled={togglingRule?.rule.id === rule.id}
        aria-label={t("automod.toggle", { name: rule.name })}
        onChange={(event) =>
          toggleRule({ rule, enabled: event.target.checked })
        }
      />
      <Button
        size="sm"
        color="neutral"
        variant="soft"
        onClick={() => openEditor(triggerType, rule)}
      >
        {t("automod.edit")}
      </Button>
    </Stack>
  );

  const ruleRow = (rule: APIAutoModRule, triggerType: AutoModTriggerType) => (
    <Stack direction="row" alignItems="center" spacing={2}>
      <Stack direction="column" spacing={0.25} flex={1} minWidth={0}>
        <Typography
          level="body-md"
          fontWeight="bold"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          {rule.name}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {summary(rule)}
        </Typography>
      </Stack>
      {ruleControls(rule, triggerType)}
    </Stack>
  );

  if (isLoading)
    return (
      <Stack justifyContent="center" py={6}>
        <CircularProgress size="sm" />
      </Stack>
    );

  if (isError || !rules)
    return (
      <Typography level="body-sm" color="danger">
        {t("automod.loadError")}
      </Typography>
    );

  const keywordRules = rules.filter(
    (rule) => rule.triggerType === AutoModTriggerType.Keyword
  );
  const keywordLimit = AUTOMOD_RULE_LIMITS[AutoModTriggerType.Keyword];

  return (
    <Stack direction="column" spacing={3} maxWidth={720}>
      <SettingsCard
        title={t("automod.types.keyword.title")}
        description={t("automod.types.keyword.description")}
      >
        {keywordRules.map((rule) => (
          <Fragment key={rule.id}>
            <Divider lineColor="muted" css={{ opacity: 0.25 }} />
            {ruleRow(rule, AutoModTriggerType.Keyword)}
          </Fragment>
        ))}
        <DashedAddButton
          label={
            keywordRules.length >= keywordLimit
              ? t("automod.keywordLimit")
              : t("automod.addKeywordRule")
          }
          disabled={keywordRules.length >= keywordLimit}
          onClick={() => openEditor(AutoModTriggerType.Keyword, null)}
        />
      </SettingsCard>

      {SINGLE_RULE_TYPES.map((triggerType) => {
        const typeKey = TRIGGER_TYPE_KEYS[triggerType];
        const rule = rules.find((entry) => entry.triggerType === triggerType);
        return (
          <SettingsCard key={triggerType}>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Stack direction="column" spacing={0.5} flex={1} minWidth={0}>
                <Typography level="body-md" fontWeight="bold">
                  {t(`automod.types.${typeKey}.title`)}
                </Typography>
                <Typography level="body-sm" textColor="muted">
                  {t(`automod.types.${typeKey}.description`)}
                </Typography>
                {rule && (
                  <Typography level="body-xs" textColor="muted">
                    {summary(rule)}
                  </Typography>
                )}
              </Stack>
              {rule ? (
                ruleControls(rule, triggerType)
              ) : (
                <Button
                  size="sm"
                  color="primary"
                  onClick={() => openEditor(triggerType, null)}
                >
                  {t("automod.setUp")}
                </Button>
              )}
            </Stack>
          </SettingsCard>
        );
      })}
    </Stack>
  );
});
