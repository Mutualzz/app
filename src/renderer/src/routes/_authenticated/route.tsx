import { useAppStore } from "@hooks/useStores";
import {
  createFileRoute,
  Navigate,
  Outlet,
  useRouterState
} from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import Loading from "@components/Loader/Loading";

export const Route = createFileRoute("/_authenticated")({
  component: observer(AuthenticatedRoute)
});

function AuthenticatedRoute() {
  const app = useAppStore();
  const isOnboardingRoute = useRouterState({
    select: (state) => state.location.pathname === "/onboarding"
  });

  if (app.isAppLoading) return <Loading />;
  if (!app.token) return <Navigate to="/login" replace />;
  if (app.needsOnboarding && !isOnboardingRoute)
    return <Navigate to="/onboarding" replace />;

  return <Outlet />;
}
