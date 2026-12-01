import Loading from "@components/Loader/Loading";
import { StaffSidebar } from "@components/Staff/StaffSidebar";
import { useAppStore } from "@hooks/useStores";
import { Stack } from "@mutualzz/ui-web";
import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";

export const Route = createFileRoute("/_authenticated/staff")({
  component: observer(StaffRoute)
});

function StaffRoute() {
  const app = useAppStore();

  if (app.isAppLoading) return <Loading />;
  if (!app.account?.isStaff) return <Navigate to="/app" replace />;

  return (
    <Stack
      direction="row"
      flex={1}
      width="100%"
      height="100%"
      minWidth={0}
      overflow="hidden"
    >
      <StaffSidebar />
      <Stack flex={1} height="100%" minWidth={0}>
        <Outlet />
      </Stack>
    </Stack>
  );
}
