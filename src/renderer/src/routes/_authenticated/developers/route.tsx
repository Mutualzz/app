import { DevelopersSidebar } from "@components/Developers/DevelopersSidebar";
import {
  SettingsDraftsProvider,
  useSettingsDrafts
} from "@components/Settings/SettingsDrafts.context";
import { Stack } from "@mutualzz/ui-web";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/_authenticated/developers")({
  component: DevelopersRoute
});

function DevelopersRoute() {
  return (
    <SettingsDraftsProvider>
      <DevelopersLayout />
    </SettingsDraftsProvider>
  );
}

function DevelopersLayout() {
  const { isDirty } = useSettingsDrafts();

  useEffect(() => {
    if (!isDirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  return (
    <Stack
      direction="row"
      flex={1}
      width="100%"
      height="100%"
      minWidth={0}
      overflow="hidden"
    >
      <DevelopersSidebar />
      <Stack flex={1} height="100%" minWidth={0}>
        <Outlet />
      </Stack>
    </Stack>
  );
}
