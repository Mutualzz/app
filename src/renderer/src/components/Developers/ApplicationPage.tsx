import { ListSkeleton } from "@components/Skeletons";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication, Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ApplicationIcon } from "./ApplicationIcon";
import { DevelopersPage } from "./DevelopersPage";
import { useApplications } from "./useApplications";

interface Props {
  applicationId: Snowflake;
  title: string;
  children: (application: APIApplication) => ReactNode;
}

export const ApplicationPage = ({ applicationId, title, children }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const { data: applications, error, isLoading } = useApplications();
  const application = applications?.find(({ id }) => id === applicationId);

  return (
    <DevelopersPage
      title={title}
      icon={
        application && <ApplicationIcon application={application} size={32} />
      }
      titleDecorator={
        application && (
          <Typography
            textColor="muted"
            minWidth={0}
            overflow="hidden"
            textOverflow="ellipsis"
            whiteSpace="nowrap"
          >
            {application.name}
          </Typography>
        )
      }
    >
      {isLoading && (
        <ListSkeleton label={tChat("loading")} count={2} leading="icon" />
      )}
      {!isLoading && !application && (
        <Typography textAlign="center" textColor="muted" py={6}>
          {error
            ? formatRestError(error, t("applications.error"))
            : t("developers.notFound")}
        </Typography>
      )}
      {application && children(application)}
    </DevelopersPage>
  );
};
