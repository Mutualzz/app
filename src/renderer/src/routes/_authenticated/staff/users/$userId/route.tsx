import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { StaffReportsSection } from "@components/Staff/sections/StaffReportsSection";
import { StaffUserActionsSection } from "@components/Staff/sections/StaffUserActionsSection";
import { StaffUserAuditSection } from "@components/Staff/sections/StaffUserAuditSection";
import { StaffUserFlagsSection } from "@components/Staff/sections/StaffUserFlagsSection";
import { StaffUserInfoSection } from "@components/Staff/sections/StaffUserInfoSection";
import { StaffLinkSignalSection } from "@components/Staff/linkSignals/StaffLinkSignalSection";
import { StaffUserNotesSection } from "@components/Staff/sections/StaffUserNotesSection";
import { StaffUserSessionsSection } from "@components/Staff/sections/StaffUserSessionsSection";
import { StaffSectionTabs } from "@components/Staff/StaffSectionTabs";
import type { StaffSection } from "@components/Staff/staffSections";
import { useAppStore } from "@hooks/useStores";
import { BitField, userFlags } from "@mutualzz/bitfield";
import type { APIPrivateUser } from "@mutualzz/types";
import { Avatar, Stack, Typography } from "@mutualzz/ui-web";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildProfileAvatarUrl,
  getUserDisplayName
} from "@utils/profileRoute.utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/users/$userId")({
  component: StaffUserRoute
});

const sections = [
  "info",
  "flags",
  "actions",
  "sessions",
  "notes",
  "reports",
  "audit"
] as const satisfies readonly StaffSection[];

function StaffUserRoute() {
  const { userId } = Route.useParams();
  const app = useAppStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");
  const { t: tChat } = useTranslation("chat");
  const { t: tSettings } = useTranslation("settings");
  const embossed = app.settings?.preferEmbossed;
  const [section, setSection] = useState<StaffSection>("info");

  const userQueryKey = ["staff-user", userId];

  const {
    data: user,
    isLoading,
    error
  } = useQuery({
    queryKey: userQueryKey,
    queryFn: () => app.rest.get<APIPrivateUser>(`/staff/users/${userId}`)
  });

  const handleUpdated = (updated: APIPrivateUser) => {
    queryClient.setQueryData<APIPrivateUser>(userQueryKey, (previous) => ({
      ...updated,
      lastSeenAt: previous?.lastSeenAt ?? null,
      ageVerifiedAt: previous?.ageVerifiedAt ?? null,
      uploadQuota: previous?.uploadQuota
    }));
    queryClient.invalidateQueries({ queryKey: ["staff-actions", userId] });
  };
  const handleForcedLogout = () => {
    queryClient.invalidateQueries({ queryKey: ["staff-actions", userId] });
    queryClient.invalidateQueries({ queryKey: ["staff-sessions", userId] });
  };

  const handleWarned = () => {
    queryClient.invalidateQueries({ queryKey: ["staff-actions", userId] });
  };

  const handleHardDeleted = () => {
    queryClient.removeQueries({ queryKey: userQueryKey });
    queryClient.invalidateQueries({ queryKey: ["staff-all-actions"] });
    navigate({ to: "/staff" });
  };

  const goToLookup = () => navigate({ to: "/staff" });

  return (
    <Stack
      flex={1}
      height="100%"
      minWidth={0}
      overflow="auto"
      width="100%"
      direction="column"
    >
      <StaffPanelHeader
        title={user ? getUserDisplayName(user) : t("nav.users")}
        icon={user && <Avatar src={buildProfileAvatarUrl(user)} size={32} />}
        titleDecorator={
          user && (
            <Typography level="body-sm" textColor="muted" whiteSpace="nowrap">
              @{user.username}
            </Typography>
          )
        }
        backLabel={t("nav.lookup")}
        onBack={goToLookup}
      />

      <Paper
        flex={1}
        height="100%"
        overflow="auto"
        width="100%"
        spacing={3}
        elevation={embossed ? 2 : 0}
        direction="column"
        px={{ xs: "0.5rem", sm: 3 }}
        py={{ xs: "0.5rem", sm: 3 }}
        borderTop="0 !important"
        borderLeft="0 !important"
        borderBottom="0 !important"
        borderBottomRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
      >
        {isLoading && <ListSkeleton label={tChat("loading")} count={4} />}

        {!isLoading && (!user || error) && (
          <Typography level="body-sm" textColor="muted">
            {tSettings("profile.viewer.userNotFound")}
          </Typography>
        )}

        {user && !error && (
          <>
            <StaffSectionTabs
              sections={sections}
              section={section}
              onSectionChange={setSection}
            />
            {section === "info" && (
              <>
                <StaffLinkSignalSection
                  subjectType="user"
                  subjectId={user.id}
                />
                <StaffUserInfoSection user={user} onUpdated={handleUpdated} />
              </>
            )}
            {section === "flags" && (
              <StaffUserFlagsSection user={user} onUpdated={handleUpdated} />
            )}
            {section === "actions" && (
              <StaffUserActionsSection
                user={user}
                onUpdated={handleUpdated}
                onForcedLogout={handleForcedLogout}
                onWarned={handleWarned}
                onHardDeleted={handleHardDeleted}
              />
            )}
            {section === "sessions" && (
              <StaffUserSessionsSection
                userId={user.id}
                protectedTarget={
                  BitField.fromString(userFlags, user.flags.toString()).has(
                    "Founder"
                  ) && !app.account?.isFounder
                }
              />
            )}
            {section === "notes" && <StaffUserNotesSection userId={user.id} />}
            {section === "reports" && (
              <StaffReportsSection target={{ userId: user.id }} />
            )}
            {section === "audit" && <StaffUserAuditSection userId={user.id} />}
          </>
        )}
      </Paper>
    </Stack>
  );
}
