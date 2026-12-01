import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { StaffPanelHeader } from "@components/Staff/StaffPanelHeader";
import { StaffSpaceLookup } from "@components/Staff/lookup/StaffSpaceLookup";
import { StaffUserLookup } from "@components/Staff/lookup/StaffUserLookup";
import {
  emptyStaffLookupFilter,
  type StaffLookupFilter,
  type StaffLookupType
} from "@components/Staff/lookup/staffLookup";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import {
  MagnifyingGlassIcon,
  PlanetIcon,
  UserIcon
} from "@phosphor-icons/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/staff/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { type?: StaffLookupType } => ({
    type: search.type === "spaces" ? "spaces" : undefined
  }),
  component: observer(StaffLookupRoute)
});

const lookupTypes = [
  { type: "users", labelKey: "nav.users", icon: UserIcon },
  { type: "spaces", labelKey: "nav.spaces", icon: PlanetIcon }
] as const;

function StaffLookupRoute() {
  const app = useAppStore();
  const navigate = useNavigate();
  const { type: activeType = "users" } = Route.useSearch();
  const { t } = useTranslation("staff");
  const embossed = app.settings?.preferEmbossed;

  const [userFilter, setUserFilter] = useState<StaffLookupFilter>(
    emptyStaffLookupFilter
  );
  const [spaceFilter, setSpaceFilter] = useState<StaffLookupFilter>(
    emptyStaffLookupFilter
  );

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
        title={t("nav.lookup")}
        icon={<MagnifyingGlassIcon size={22} weight="bold" />}
      />

      <Paper
        flex={1}
        height="100%"
        overflow="auto"
        width="100%"
        spacing={1.25}
        alignItems="center"
        borderTopRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
        borderBottomRightRadius={{ xs: "0.75rem", sm: "1.25rem", md: "1.5rem" }}
        elevation={embossed ? 2 : 0}
        direction="column"
        px={{ xs: "0.5rem", sm: 3 }}
        py={{ xs: "0.5rem", sm: 3 }}
        borderTop="0 !important"
        borderLeft="0 !important"
        borderBottom="0 !important"
      >
        <Stack direction="column" spacing={1.5} width="100%" maxWidth={520}>
          <Paper
            variant="soft"
            direction="row"
            borderRadius={12}
            p={1}
            spacing={1}
            boxShadow="none !important"
          >
            {lookupTypes.map(({ type, labelKey, icon: TypeIcon }) => {
              const active = type === activeType;

              return (
                <Button
                  key={type}
                  expand
                  variant={active ? "solid" : "plain"}
                  color={active ? "primary" : "neutral"}
                  aria-pressed={active}
                  startDecorator={
                    <TypeIcon weight={active ? "fill" : "regular"} />
                  }
                  onClick={() =>
                    navigate({
                      to: "/staff",
                      search: { type: type === "spaces" ? type : undefined },
                      replace: true
                    })
                  }
                >
                  {t(labelKey)}
                </Button>
              );
            })}
          </Paper>

          {activeType === "spaces" ? (
            <StaffSpaceLookup
              filter={spaceFilter}
              onFilterChange={setSpaceFilter}
            />
          ) : (
            <StaffUserLookup
              filter={userFilter}
              onFilterChange={setUserFilter}
            />
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
