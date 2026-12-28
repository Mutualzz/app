import { Button } from "@components/Button";
import { ApplicationCreateModal } from "@components/Modals/ApplicationCreateModal";
import { ListSkeleton } from "@components/Skeletons";
import { useModal } from "@contexts/Modal.context";
import { formatRestError } from "@mutualzz/client";
import type { Snowflake } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { MAX_APPLICATIONS_PER_USER } from "@mutualzz/validators";
import { PlusIcon, SquaresFourIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ApplicationIcon } from "./ApplicationIcon";
import { DevelopersPage } from "./DevelopersPage";
import { useApplications } from "./useApplications";

export const ApplicationList = () => {
  const { t } = useTranslation("settings");
  const { t: tChat } = useTranslation("chat");
  const navigate = useNavigate();
  const { openModal } = useModal();
  const { data: applications, error, isLoading } = useApplications();
  const count = applications?.length ?? 0;

  const openApplication = (applicationId: Snowflake) =>
    navigate({
      to: "/developers/applications/$applicationId",
      params: { applicationId }
    });

  return (
    <DevelopersPage
      title={t("pages.applications")}
      icon={<SquaresFourIcon size={24} weight="fill" />}
      trailing={
        <Button
          color="success"
          startDecorator={<PlusIcon weight="bold" />}
          disabled={!applications || count >= MAX_APPLICATIONS_PER_USER}
          onClick={() =>
            openModal(
              "create-application",
              <ApplicationCreateModal
                onCreated={({ id }) => openApplication(id)}
              />
            )
          }
          css={{ flexShrink: 0 }}
        >
          {t("applications.create")}
        </Button>
      }
    >
      <Stack direction="column" spacing={0.5}>
        <Typography textColor="muted">{t("developers.intro")}</Typography>
        {applications && (
          <Typography level="body-xs" textColor="muted">
            {t("applications.limit", {
              count,
              max: MAX_APPLICATIONS_PER_USER
            })}
          </Typography>
        )}
      </Stack>

      {isLoading && (
        <ListSkeleton label={tChat("loading")} count={2} leading="icon" />
      )}

      {!isLoading && count === 0 && (
        <Typography textAlign="center" textColor="muted" py={6}>
          {error
            ? formatRestError(error, t("applications.error"))
            : t("applications.empty")}
        </Typography>
      )}

      {applications && count > 0 && (
        <Stack
          display="grid"
          gap={2}
          css={{
            gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))"
          }}
        >
          {applications.map((application) => (
            <Button
              key={application.id}
              fullWidth
              variant="outlined"
              color="neutral"
              padding={16}
              onClick={() => openApplication(application.id)}
              css={{ minWidth: 0 }}
            >
              <Stack
                direction="column"
                alignItems="center"
                spacing={2}
                width="100%"
                minWidth={0}
              >
                <ApplicationIcon application={application} size={80} />
                <Typography
                  level="body-md"
                  fontWeight="bold"
                  textColor="inherit"
                  width="100%"
                  textAlign="center"
                  overflow="hidden"
                  textOverflow="ellipsis"
                  whiteSpace="nowrap"
                >
                  {application.name}
                </Typography>
              </Stack>
            </Button>
          ))}
        </Stack>
      )}
    </DevelopersPage>
  );
};
