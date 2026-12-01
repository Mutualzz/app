import { UserSettingsModal } from "@components/UserSettings/UserSettingsModal";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import i18n from "../../i18n";
import { useRouter } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { toast } from "react-toastify";
import { DISCORD_IMPORT_PAGE } from "@renderer/utils/discordImportReturn";

export const SettingsReturnHandler = observer(() => {
  const app = useAppStore();
  const router = useRouter();
  const { openModal, isModalOpen } = useModal();

  useEffect(() => {
    if (!app.token || !app.isGatewayReady) return;

    const openReturn = () => {
      const page = sessionStorage.getItem("settings-return");
      if (!page) return;

      sessionStorage.removeItem("settings-return");
      const isImportReturn = page === DISCORD_IMPORT_PAGE;
      const isInOnboarding =
        app.needsOnboarding || router.state.location.pathname === "/onboarding";
      if (isImportReturn && isInOnboarding) return;

      if (!isModalOpen("user-settings")) {
        openModal("user-settings", <UserSettingsModal redirectTo={page} />);
      }

      if (!isImportReturn)
        toast.success(i18n.t("settings:discord.linkedToast"), {
          toastId: "discord-linked"
        });
    };

    openReturn();
    window.addEventListener("settings-return", openReturn);
    return () => window.removeEventListener("settings-return", openReturn);
  }, [
    app.token,
    app.isGatewayReady,
    isModalOpen,
    openModal,
    app.needsOnboarding,
    router
  ]);

  return null;
});
