import { UserSettingsModal } from "@components/UserSettings/UserSettingsModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  createFileRoute,
  useCanGoBack,
  useNavigate,
  useRouter
} from "@tanstack/react-router";
import { navigateToResumeRoute } from "@utils/index";
import { useEffect } from "react";

export const Route = createFileRoute("/_authenticated/changelogs/$changelogId")(
  {
    component: ChangelogLinkRoute
  }
);

function ChangelogLinkRoute() {
  const { changelogId } = Route.useParams();
  const app = useAppStore();
  const { openModal } = useModal();
  const router = useRouter();
  const navigate = useNavigate();
  const canGoBack = useCanGoBack();

  useEffect(() => {
    openModal(
      "user-settings",
      <UserSettingsModal redirectTo="whats-new" changelogId={changelogId} />
    );

    if (canGoBack) router.history.back();
    else navigateToResumeRoute(app, navigate);
  }, [changelogId]);

  return null;
}
