import { ProfileEditorPage } from "@components/Profile/editor/ProfileEditorPage";
import { useAppStore } from "@hooks/useStores";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import Loading from "@components/Loader/Loading";

interface ProfileEditorSearch {
  spaceId?: string;
}

export const Route = createFileRoute("/_authenticated/profile")({
  validateSearch: (search: Record<string, unknown>): ProfileEditorSearch =>
    typeof search.spaceId === "string" && /^\d{1,20}$/.test(search.spaceId)
      ? { spaceId: search.spaceId }
      : {},
  component: observer(RouteComponent)
});

function RouteComponent() {
  const app = useAppStore();
  const { spaceId } = Route.useSearch();

  if (app.isAppLoading) return <Loading />;
  if (!app.account) return <Navigate to="/login" replace />;

  return <ProfileEditorPage key={spaceId ?? "main"} initialSpaceId={spaceId} />;
}
