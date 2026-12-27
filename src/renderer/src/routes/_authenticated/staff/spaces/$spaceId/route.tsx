import { Paper } from "@components/Paper";
import { ListSkeleton } from "@components/Skeletons";
import { SpaceBadge } from "@components/Space/SpaceBadge";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { StaffSectionTabs } from "@components/Staff/StaffSectionTabs";
import { StaffLinkSignalSection } from "@components/Staff/linkSignals/StaffLinkSignalSection";
import { StaffReportsSection } from "@components/Staff/sections/StaffReportsSection";
import { StaffSpaceActionsSection } from "@components/Staff/sections/StaffSpaceActionsSection";
import { StaffSpaceAuditSection } from "@components/Staff/sections/StaffSpaceAuditSection";
import { SpaceAuditLogList } from "@components/SpaceAuditLog/SpaceAuditLogList";
import { StaffSpaceFlagsSection } from "@components/Staff/sections/StaffSpaceFlagsSection";
import { StaffSpaceInfoSection } from "@components/Staff/sections/StaffSpaceInfoSection";
import { StaffSpaceNotesSection } from "@components/Staff/sections/StaffSpaceNotesSection";
import { useAppStore } from "@hooks/useStores";
import type { APIStaffSpace } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/spaces/$spaceId")({
  component: StaffSpaceRoute
});

const sections = [
  "info",
  "flags",
  "actions",
  "notes",
  "reports",
  "audit",
  "spaceLog"
] as const;
type StaffSpaceSection = (typeof sections)[number];

function StaffSpaceRoute() {
  const { spaceId } = Route.useParams();
  const app = useAppStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;
  const [section, setSection] = useState<StaffSpaceSection>("info");

  const spaceQueryKey = ["staff-space", spaceId];

  const {
    data: space,
    isLoading,
    error
  } = useQuery({
    queryKey: spaceQueryKey,
    queryFn: async () => {
      const ack = await app.gateway.getStaffSpace(spaceId);
      if (!ack.ok) throw new Error(ack.message);
      return ack.space;
    }
  });

  const goToLookup = () =>
    navigate({ to: "/staff", search: { type: "spaces" } });

  const invalidateLists = () => {
    queryClient.invalidateQueries({ queryKey: ["staff-spaces"] });
    queryClient.invalidateQueries({ queryKey: ["staff-all-actions"] });
    queryClient.invalidateQueries({
      queryKey: ["staff-space-actions", spaceId]
    });
  };

  const handleUpdated = (updated: APIStaffSpace) => {
    queryClient.setQueryData<APIStaffSpace>(spaceQueryKey, updated);
    invalidateLists();
  };

  const handleDeleted = () => {
    invalidateLists();
    goToLookup();
  };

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
        title={space?.name ?? t("nav.spaces")}
        icon={space && <SpaceIcon space={space} size={32} />}
        titleDecorator={space && <SpaceBadge flags={space.flags} size={20} />}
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
        {isLoading && <ListSkeleton label={t("home.loading")} count={4} />}

        {!isLoading && (!space || error) && (
          <Typography level="body-sm" textColor="muted">
            {error?.message || t("space.notFound")}
          </Typography>
        )}

        {space && !error && (
          <>
            <StaffSectionTabs
              sections={sections}
              section={section}
              onSectionChange={setSection}
            />
            {section === "info" && (
              <>
                <StaffLinkSignalSection
                  subjectType="space"
                  subjectId={space.id}
                />
                <StaffSpaceInfoSection space={space} />
              </>
            )}
            {section === "flags" && (
              <StaffSpaceFlagsSection space={space} onUpdated={handleUpdated} />
            )}
            {section === "actions" && (
              <StaffSpaceActionsSection
                space={space}
                onUpdated={handleUpdated}
                onDeleted={handleDeleted}
              />
            )}
            {section === "notes" && (
              <StaffSpaceNotesSection spaceId={space.id} />
            )}
            {section === "reports" && (
              <StaffReportsSection target={{ spaceId: space.id }} />
            )}
            {section === "audit" && (
              <StaffSpaceAuditSection spaceId={space.id} />
            )}
            {section === "spaceLog" && (
              <Stack direction="column" maxWidth={720}>
                <SpaceAuditLogList spaceId={space.id} />
              </Stack>
            )}
          </>
        )}
      </Paper>
    </Stack>
  );
}
