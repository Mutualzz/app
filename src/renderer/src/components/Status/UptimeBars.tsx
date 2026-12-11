import { Tooltip } from "@components/Tooltip";
import { formatColor } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import dayjs from "dayjs";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { DailyUptime } from "./statusApi";
import { formatUptime, lastDays, uptimeColor } from "./statusFormat";

interface UptimeBarsProps {
  daily: DailyUptime[];
  days: number;
}

export const UptimeBars = ({ daily, days }: UptimeBarsProps) => {
  const { t } = useTranslation("common");
  const { theme } = useTheme();

  const slots = useMemo(() => {
    const byDay = new Map(daily.map((entry) => [entry.day, entry]));
    return lastDays(days).map(
      (day) => byDay.get(day) ?? { day, uptime: null, latencyMs: null }
    );
  }, [daily, days]);

  const emptyColor = formatColor(theme.colors.neutral, {
    alpha: 25,
    format: "hexa"
  });

  return (
    <Stack direction="column" gap={1}>
      <Stack direction="row" gap={0.25} height={28} alignItems="stretch">
        {slots.map((slot) => (
          <Tooltip
            key={slot.day}
            placement="top"
            content={
              <Stack direction="column" gap={0.5}>
                <Typography level="body-sm" fontWeight="bold">
                  {dayjs(slot.day).format("MMM D, YYYY")}
                </Typography>
                <Typography level="body-sm" textColor="muted">
                  {slot.uptime === null
                    ? t("statusPage.noData")
                    : t("statusPage.uptime", {
                        uptime: formatUptime(slot.uptime)
                      })}
                </Typography>
                {slot.latencyMs !== null && (
                  <Typography level="body-sm" textColor="muted">
                    {t("statusPage.latency", { latency: slot.latencyMs })}
                  </Typography>
                )}
              </Stack>
            }
          >
            <div
              css={{
                flex: 1,
                minWidth: 2,
                borderRadius: 2,
                backgroundColor: uptimeColor(theme, slot.uptime) ?? emptyColor
              }}
            />
          </Tooltip>
        ))}
      </Stack>
      <Stack direction="row" justifyContent="space-between">
        <Typography level="body-xs" textColor="muted">
          {t("statusPage.daysAgo", { days })}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          {t("statusPage.today")}
        </Typography>
      </Stack>
    </Stack>
  );
};
