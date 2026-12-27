import { ChannelName } from "@components/Channel/ChannelName";
import { Paper } from "@components/Paper";
import { SettingsCard } from "@components/Settings/SettingsCard";
import {
  type SettingsTab,
  SettingsTabs
} from "@components/Settings/SettingsTabs";
import { useSpaceOnboarding } from "@components/SpaceOnboarding/useSpaceOnboarding";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpaceInsights,
  SPACE_INSIGHTS_RANGES,
  type SpaceInsightsRange
} from "@mutualzz/types";
import {
  Chart,
  CircularProgress,
  LinearProgress,
  Option,
  Select,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  formatInsightsDate,
  formatInsightsDay,
  formatInsightsTick,
  INSIGHTS_STALE_MS,
  insightsQueryKey,
  JOIN_SOURCE_KEYS,
  numberFormatter,
  percentFormatter,
  share
} from "./insights.utils";

interface Props {
  space: Space;
}

const INSIGHTS_TABS = [
  "overview",
  "growth",
  "engagement",
  "voice",
  "retention",
  "onboarding"
] as const;

type InsightsTab = (typeof INSIGHTS_TABS)[number];

interface StatTileProps {
  label: string;
  value: string;
  detail?: string;
}

const StatTile = ({ label, value, detail }: StatTileProps) => (
  <Paper
    variant="outlined"
    direction="column"
    borderRadius={12}
    p={2.5}
    spacing={0.5}
    flex={1}
    minWidth={150}
  >
    <Typography level="body-sm" textColor="muted">
      {label}
    </Typography>
    <Typography level="h5" fontWeight="bold">
      {value}
    </Typography>
    {detail && (
      <Typography level="body-xs" textColor="muted">
        {detail}
      </Typography>
    )}
  </Paper>
);

const ShareRow = ({
  label,
  value,
  fraction
}: {
  label: ReactNode;
  value: string;
  fraction: number | null;
}) => (
  <Stack direction="column" spacing={0.75}>
    <Stack direction="row" alignItems="center" spacing={1.5}>
      <Stack flex={1} minWidth={0}>
        {typeof label === "string" ? (
          <Typography level="body-sm">{label}</Typography>
        ) : (
          label
        )}
      </Stack>
      <Typography level="body-sm" fontWeight="bold">
        {value}
      </Typography>
    </Stack>
    <LinearProgress
      determinate
      value={(fraction ?? 0) * 100}
      length="100%"
      thickness={6}
      color="primary"
    />
  </Stack>
);

const ChartBlock = ({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) => (
  <Stack direction="column" spacing={1}>
    <Typography level="body-sm" fontWeight="bold" textColor="secondary">
      {title}
    </Typography>
    {children}
  </Stack>
);

export const SpaceInsightsSettings = observer(({ space }: Props) => {
  const app = useAppStore();
  const { t, i18n } = useTranslation("space");
  const [range, setRange] = useState<SpaceInsightsRange>(30);
  const [tab, setTab] = useState<InsightsTab>("overview");
  const numbers = numberFormatter(i18n.language);
  const percents = percentFormatter(i18n.language);
  const formatNumber = (value: number) => numbers.format(value);
  const formatShare = (part: number, whole: number) => {
    const fraction = share(part, whole);
    return fraction === null ? "—" : percents.format(fraction);
  };

  const {
    data: insights,
    isLoading,
    isError
  } = useQuery({
    queryKey: insightsQueryKey(space.id, range),
    queryFn: () =>
      app.rest.get<APISpaceInsights>(`/spaces/${space.id}/insights`, {
        range: String(range)
      }),
    staleTime: INSIGHTS_STALE_MS
  });
  const { data: onboarding } = useSpaceOnboarding(space.id);
  const prompts = onboarding?.prompts ?? [];
  const tabs: SettingsTab<InsightsTab>[] = INSIGHTS_TABS.filter(
    (tabId) => tabId !== "onboarding" || prompts.length > 0
  ).map((tabId) => ({ id: tabId, label: t(`insights.tabs.${tabId}`) }));
  const visibleTab = tabs.some((entry) => entry.id === tab) ? tab : "overview";

  const trackingNote =
    insights?.trackingSince && insights.trackingSince > insights.from
      ? t("insights.trackingSince", {
          date: formatInsightsDate(insights.trackingSince)
        })
      : insights && !insights.trackingSince
        ? t("insights.trackingSoon")
        : null;

  const rangePicker = (
    <Stack direction="column" spacing={1}>
      <Stack direction="column" spacing={0.5} width={220}>
        <Typography level="body-xs" fontWeight={600} textColor="muted">
          {t("insights.range")}
        </Typography>
        <Select
          color="neutral"
          value={String(range)}
          onValueChange={(value) =>
            setRange(Number(value) as SpaceInsightsRange)
          }
        >
          {SPACE_INSIGHTS_RANGES.map((days) => (
            <Option key={days} value={String(days)}>
              {t("insights.lastDays", { count: days })}
            </Option>
          ))}
        </Select>
      </Stack>
      {trackingNote && (
        <Typography level="body-sm" textColor="muted">
          {trackingNote}
        </Typography>
      )}
    </Stack>
  );

  const header = (
    <>
      {rangePicker}
      <SettingsTabs<InsightsTab>
        variant="underline"
        label={t("nav.pages.insights")}
        tabs={tabs}
        current={visibleTab}
        onChange={setTab}
      />
    </>
  );

  if (isLoading)
    return (
      <Stack direction="column" spacing={3} maxWidth={880}>
        {header}
        <Stack justifyContent="center" py={6}>
          <CircularProgress size="sm" />
        </Stack>
      </Stack>
    );

  if (isError || !insights)
    return (
      <Stack direction="column" spacing={3} maxWidth={880}>
        {header}
        <Typography level="body-sm" color="danger">
          {t("insights.loadError")}
        </Typography>
      </Stack>
    );

  const { summary, days, activation } = insights;
  const labels = days.map((day) => day.day);
  const chartProps = {
    labels,
    formatValue: formatNumber,
    formatLabel: formatInsightsDay,
    formatTick: formatInsightsTick
  };
  const firstMembers = days[0]?.members ?? 0;
  const memberChange = summary.members - firstMembers;
  const departures = summary.leaves + summary.kicks + summary.bans;
  const totalSourceJoins = insights.joinSources.reduce(
    (total, entry) => total + entry.joins,
    0
  );
  const channelsById = new Map(
    space.channels.map((channel) => [channel.id, channel])
  );
  const onboardingCounts = new Map(
    insights.onboarding.options.map((option) => [
      option.optionId,
      option.members
    ])
  );

  const overviewSection = (
    <>
      <Stack direction="row" spacing={2} flexWrap="wrap">
        <StatTile
          label={t("insights.stats.members")}
          value={formatNumber(summary.members)}
          detail={t("insights.stats.memberChange", {
            change: `${memberChange >= 0 ? "+" : ""}${formatNumber(memberChange)}`
          })}
        />
        <StatTile
          label={t("insights.stats.communicators")}
          value={formatNumber(summary.communicators)}
          detail={
            summary.visitors >= summary.communicators && summary.visitors > 0
              ? t("insights.stats.ofVisitors", {
                  share: formatShare(summary.communicators, summary.visitors)
                })
              : undefined
          }
        />
        <StatTile
          label={t("insights.stats.visitors")}
          value={formatNumber(summary.visitors)}
        />
        <StatTile
          label={t("insights.stats.messages")}
          value={formatNumber(summary.messages)}
        />
      </Stack>
      <SettingsCard>
        <ChartBlock title={t("insights.growth.members")}>
          <Chart
            {...chartProps}
            ariaLabel={t("insights.growth.members")}
            series={[
              {
                id: "members",
                label: t("insights.stats.members"),
                values: days.map((day) => day.members)
              }
            ]}
          />
        </ChartBlock>
        <ChartBlock title={t("insights.stats.messages")}>
          <Chart
            {...chartProps}
            type="bar"
            ariaLabel={t("insights.stats.messages")}
            series={[
              {
                id: "messages",
                label: t("insights.stats.messages"),
                values: days.map((day) => day.messages)
              }
            ]}
          />
        </ChartBlock>
      </SettingsCard>
    </>
  );

  const sections: Record<InsightsTab, ReactNode> = {
    overview: overviewSection,
    growth: (
      <SettingsCard
        title={t("insights.growth.title")}
        description={t("insights.growth.description")}
      >
        <ChartBlock title={t("insights.growth.members")}>
          <Chart
            {...chartProps}
            ariaLabel={t("insights.growth.members")}
            series={[
              {
                id: "members",
                label: t("insights.stats.members"),
                values: days.map((day) => day.members)
              }
            ]}
          />
        </ChartBlock>
        <ChartBlock title={t("insights.growth.joinsAndLeaves")}>
          <Chart
            {...chartProps}
            type="bar"
            ariaLabel={t("insights.growth.joinsAndLeaves")}
            series={[
              {
                id: "joins",
                label: t("insights.growth.joins"),
                values: days.map((day) => day.joins)
              },
              {
                id: "leaves",
                label: t("insights.growth.leaves"),
                values: days.map((day) => day.leaves + day.kicks + day.bans)
              }
            ]}
          />
          <Typography level="body-xs" textColor="muted">
            {t("insights.growth.totals", {
              joins: formatNumber(summary.joins),
              leaves: formatNumber(departures),
              kicks: formatNumber(summary.kicks),
              bans: formatNumber(summary.bans)
            })}
          </Typography>
        </ChartBlock>
        <Stack direction="row" spacing={4} flexWrap="wrap">
          <Stack direction="column" spacing={1.5} flex={1} minWidth={240}>
            <Typography level="body-sm" fontWeight="bold" textColor="secondary">
              {t("insights.growth.sources")}
            </Typography>
            {insights.joinSources.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("insights.growth.noJoins")}
              </Typography>
            ) : (
              insights.joinSources.map((entry) => (
                <ShareRow
                  key={entry.source}
                  label={t(
                    `insights.growth.sourceNames.${JOIN_SOURCE_KEYS[entry.source]}`
                  )}
                  value={formatNumber(entry.joins)}
                  fraction={share(entry.joins, totalSourceJoins)}
                />
              ))
            )}
          </Stack>
          <Stack direction="column" spacing={1.5} flex={1} minWidth={240}>
            <Typography level="body-sm" fontWeight="bold" textColor="secondary">
              {t("insights.growth.topInvites")}
            </Typography>
            {insights.topInvites.length === 0 ? (
              <Typography level="body-sm" textColor="muted">
                {t("insights.growth.noInvites")}
              </Typography>
            ) : (
              insights.topInvites.map((invite) => (
                <Stack
                  key={invite.code}
                  direction="row"
                  alignItems="center"
                  spacing={1.5}
                >
                  <Typography
                    level="body-sm"
                    flex={1}
                    css={{ fontFamily: "monospace" }}
                  >
                    {invite.code}
                  </Typography>
                  <Typography level="body-sm" fontWeight="bold">
                    {formatNumber(invite.joins)}
                  </Typography>
                </Stack>
              ))
            )}
          </Stack>
        </Stack>
      </SettingsCard>
    ),
    engagement: (
      <SettingsCard
        title={t("insights.engagement.title")}
        description={t("insights.engagement.description")}
      >
        <ChartBlock title={t("insights.engagement.people")}>
          <Chart
            {...chartProps}
            ariaLabel={t("insights.engagement.people")}
            series={[
              {
                id: "visitors",
                label: t("insights.stats.visitors"),
                values: days.map((day) => day.visitors),
                color: "neutral"
              },
              {
                id: "communicators",
                label: t("insights.stats.communicators"),
                values: days.map((day) => day.communicators),
                color: "primary"
              }
            ]}
          />
        </ChartBlock>
        <ChartBlock title={t("insights.stats.messages")}>
          <Chart
            {...chartProps}
            type="bar"
            ariaLabel={t("insights.stats.messages")}
            series={[
              {
                id: "messages",
                label: t("insights.stats.messages"),
                values: days.map((day) => day.messages)
              }
            ]}
          />
        </ChartBlock>
        <Stack direction="column" spacing={1}>
          <Typography level="body-sm" fontWeight="bold" textColor="secondary">
            {t("insights.engagement.topChannels")}
          </Typography>
          {insights.topChannels.length === 0 ? (
            <Typography level="body-sm" textColor="muted">
              {t("insights.engagement.noChannels")}
            </Typography>
          ) : (
            <Stack direction="column" spacing={0.75}>
              <Stack direction="row" spacing={1.5}>
                <Typography level="body-xs" textColor="muted" flex={1}>
                  {t("insights.engagement.channel")}
                </Typography>
                <Typography
                  level="body-xs"
                  textColor="muted"
                  width={90}
                  textAlign="right"
                >
                  {t("insights.stats.messages")}
                </Typography>
                <Typography
                  level="body-xs"
                  textColor="muted"
                  width={90}
                  textAlign="right"
                >
                  {t("insights.engagement.talkers")}
                </Typography>
                <Typography
                  level="body-xs"
                  textColor="muted"
                  width={110}
                  textAlign="right"
                >
                  {t("insights.voice.minutes")}
                </Typography>
              </Stack>
              {insights.topChannels.map((entry) => {
                const channel = channelsById.get(entry.channelId);
                return (
                  <Stack
                    key={entry.channelId}
                    direction="row"
                    alignItems="center"
                    spacing={1.5}
                  >
                    <Stack flex={1} minWidth={0}>
                      {channel ? (
                        <Typography level="body-sm">
                          <ChannelName
                            prefix="#"
                            name={channel.name}
                            spaceId={space.id}
                          />
                        </Typography>
                      ) : (
                        <Typography level="body-sm" textColor="muted">
                          {t("insights.engagement.deletedChannel")}
                        </Typography>
                      )}
                    </Stack>
                    <Typography level="body-sm" width={90} textAlign="right">
                      {formatNumber(entry.messages)}
                    </Typography>
                    <Typography level="body-sm" width={90} textAlign="right">
                      {formatNumber(entry.talkers)}
                    </Typography>
                    <Typography level="body-sm" width={110} textAlign="right">
                      {formatNumber(entry.voiceMinutes)}
                    </Typography>
                  </Stack>
                );
              })}
            </Stack>
          )}
        </Stack>
      </SettingsCard>
    ),
    voice: (
      <SettingsCard
        title={t("insights.voice.title")}
        description={t("insights.voice.description")}
      >
        <Stack direction="row" spacing={2} flexWrap="wrap">
          <StatTile
            label={t("insights.voice.minutes")}
            value={formatNumber(summary.voiceMinutes)}
          />
          <StatTile
            label={t("insights.voice.members")}
            value={formatNumber(summary.voiceMembers)}
          />
        </Stack>
        <ChartBlock title={t("insights.voice.minutes")}>
          <Chart
            {...chartProps}
            type="bar"
            ariaLabel={t("insights.voice.minutes")}
            series={[
              {
                id: "voiceMinutes",
                label: t("insights.voice.minutes"),
                values: days.map((day) => day.voiceMinutes)
              }
            ]}
          />
        </ChartBlock>
      </SettingsCard>
    ),
    retention: (
      <SettingsCard
        title={t("insights.activation.title")}
        description={t("insights.activation.description")}
      >
        <Stack direction="row" spacing={2} flexWrap="wrap">
          <StatTile
            label={t("insights.activation.newMembers")}
            value={formatNumber(activation.newMembers)}
          />
          <StatTile
            label={t("insights.activation.activated")}
            value={formatShare(activation.activated, activation.newMembers)}
            detail={t("insights.activation.activatedDetail")}
          />
          <StatTile
            label={t("insights.activation.firstWeek")}
            value={formatShare(
              activation.firstWeekRetained,
              activation.firstWeekEligible
            )}
            detail={t("insights.activation.retentionDetail", {
              retained: formatNumber(activation.firstWeekRetained),
              eligible: formatNumber(activation.firstWeekEligible)
            })}
          />
          <StatTile
            label={t("insights.activation.firstMonth")}
            value={formatShare(
              activation.firstMonthRetained,
              activation.firstMonthEligible
            )}
            detail={t("insights.activation.retentionDetail", {
              retained: formatNumber(activation.firstMonthRetained),
              eligible: formatNumber(activation.firstMonthEligible)
            })}
          />
        </Stack>
      </SettingsCard>
    ),
    onboarding: (
      <SettingsCard
        title={t("insights.onboarding.title")}
        description={t("insights.onboarding.description", {
          respondents: formatNumber(insights.onboarding.respondents)
        })}
      >
        {prompts.map((prompt) => (
          <Stack key={prompt.id} direction="column" spacing={1.5}>
            <Typography level="body-sm" fontWeight="bold" textColor="secondary">
              {prompt.title}
            </Typography>
            {prompt.options.map((option) => {
              const members = onboardingCounts.get(option.id) ?? 0;
              return (
                <ShareRow
                  key={option.id}
                  label={option.title}
                  value={formatNumber(members)}
                  fraction={share(members, insights.onboarding.respondents)}
                />
              );
            })}
          </Stack>
        ))}
      </SettingsCard>
    )
  };

  return (
    <Stack direction="column" spacing={3} maxWidth={880}>
      {header}
      {sections[visibleTab]}
    </Stack>
  );
});
