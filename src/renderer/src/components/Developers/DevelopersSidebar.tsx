import { useOpenExternalLink } from "@components/Link";
import {
  PanelNavButton,
  PanelNavGroup,
  PanelSidebar
} from "@components/Panel/PanelSidebar";
import { useSettingsDrafts } from "@components/Settings/SettingsDrafts.context";
import { useAppStore } from "@hooks/useStores";
import type { Snowflake } from "@mutualzz/types";
import { Option, Select, Stack, Typography } from "@mutualzz/ui-web";
import {
  BookOpenIcon,
  CodeIcon,
  DownloadSimpleIcon,
  InfoIcon,
  RobotIcon,
  SquaresFourIcon
} from "@phosphor-icons/react";
import { useLocation, useNavigate, useParams } from "@tanstack/react-router";
import { navigateToResumeRoute } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { ApplicationIcon } from "./ApplicationIcon";
import { useApplications } from "./useApplications";

const DOCS_URL = "https://docs.mutualzz.com";

const APPLICATION_PAGES = [
  {
    to: "/developers/applications/$applicationId",
    icon: InfoIcon,
    labelKey: "developers.general"
  },
  {
    to: "/developers/applications/$applicationId/installation",
    icon: DownloadSimpleIcon,
    labelKey: "developers.installation"
  },
  {
    to: "/developers/applications/$applicationId/bot",
    icon: RobotIcon,
    labelKey: "bot.title"
  }
] as const;

type ApplicationPagePath = (typeof APPLICATION_PAGES)[number]["to"];

export const DevelopersSidebar = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const navigate = useNavigate();
  const { leave } = useSettingsDrafts();
  const openExternalLink = useOpenExternalLink();
  const { data: applications } = useApplications();
  const { applicationId } = useParams({ strict: false });
  const pathname = useLocation({ select: (location) => location.pathname });
  const application = applications?.find(({ id }) => id === applicationId);

  const activePath =
    APPLICATION_PAGES.find(
      ({ to }) =>
        applicationId &&
        to.replace("$applicationId", applicationId) ===
          pathname.replace(/\/$/, "")
    )?.to ?? APPLICATION_PAGES[0].to;

  const openPage = (to: ApplicationPagePath, targetId: Snowflake) => {
    if (to === activePath && targetId === applicationId) return;
    leave(() => navigate({ to, params: { applicationId: targetId } }));
  };

  return (
    <PanelSidebar
      title={t("developers.title")}
      icon={CodeIcon}
      onExit={() => leave(() => navigateToResumeRoute(app, navigate))}
    >
      {(collapsed) => (
        <>
          <PanelNavGroup collapsed={collapsed}>
            <PanelNavButton
              icon={SquaresFourIcon}
              label={t("pages.applications")}
              active={!applicationId}
              collapsed={collapsed}
              onClick={() => leave(() => navigate({ to: "/developers" }))}
            />
            <PanelNavButton
              icon={BookOpenIcon}
              label={t("developers.documentation")}
              collapsed={collapsed}
              onClick={() => openExternalLink(new URL(DOCS_URL))}
            />
          </PanelNavGroup>
          {applications && application && (
            <>
              {!collapsed && (
                <Select
                  aria-label={t("developers.switch")}
                  color="neutral"
                  variant="outlined"
                  value={application.id}
                  onValueChange={(value) => openPage(activePath, String(value))}
                >
                  {applications.map((option) => (
                    <Option key={option.id} value={option.id}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1.5}
                        minWidth={0}
                      >
                        <ApplicationIcon application={option} size={24} />
                        <Typography
                          level="body-sm"
                          textColor="inherit"
                          minWidth={0}
                          overflow="hidden"
                          textOverflow="ellipsis"
                          whiteSpace="nowrap"
                        >
                          {option.name}
                        </Typography>
                      </Stack>
                    </Option>
                  ))}
                </Select>
              )}
              <PanelNavGroup collapsed={collapsed}>
                {APPLICATION_PAGES.map(({ to, icon, labelKey }) => (
                  <PanelNavButton
                    key={to}
                    icon={icon}
                    label={t(labelKey)}
                    active={to === activePath}
                    collapsed={collapsed}
                    onClick={() => openPage(to, application.id)}
                  />
                ))}
              </PanelNavGroup>
            </>
          )}
        </>
      )}
    </PanelSidebar>
  );
});
