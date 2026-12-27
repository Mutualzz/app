import {
  WhatsNewModal,
  WHATS_NEW_MODAL_ID
} from "@components/Modals/WhatsNewModal";
import { PROFILE_NUDGE_MODAL_ID } from "@components/Onboarding/ProfileNudge";
import { isProfileNudgePending } from "@components/Onboarding/profileNudgeState";
import { useModal } from "@contexts/Modal.context";
import { CHANGELOG_PLATFORM } from "@components/Changelog/changelogPlatform";
import { useAppStore } from "@hooks/useStores";
import { UserSettingsModal } from "@components/UserSettings/UserSettingsModal";
import type { APIUnseenChangelog } from "@mutualzz/types";
import { observer } from "mobx-react-lite";
import { useEffect, useRef } from "react";

export const ChangelogPrompt = observer(() => {
  const app = useAppStore();
  const { openModal, isModalOpen } = useModal();
  const shownIdsRef = useRef(new Set<string>());
  const inFlightRef = useRef(false);
  const version = app.versions.app;
  const isNudgePending =
    isProfileNudgePending() || isModalOpen(PROFILE_NUDGE_MODAL_ID);

  useEffect(() => {
    if (!app.isGatewayReady || !app.token || !version) return;
    if (app.needsOnboarding || isNudgePending || app.settings?.showTour) return;
    if (inFlightRef.current) return;

    inFlightRef.current = true;

    void (async () => {
      try {
        const changelog = await app.rest.get<APIUnseenChangelog | null>(
          "/changelogs/unseen",
          {
            platform: CHANGELOG_PLATFORM,
            version
          }
        );

        if (!changelog) return;
        if (shownIdsRef.current.has(changelog.id)) return;
        if (isModalOpen(WHATS_NEW_MODAL_ID)) return;

        shownIdsRef.current.add(changelog.id);

        const ack = async () => {
          await app.rest.post(`/changelogs/${changelog.id}/ack`);
          app.settings?.markChangelogSeen(changelog.id);
        };

        openModal(
          WHATS_NEW_MODAL_ID,
          <WhatsNewModal
            changelog={changelog}
            missedCount={changelog.missedCount ?? 0}
            onAck={ack}
            onSeeAll={() => {
              openModal(
                "user-settings",
                <UserSettingsModal redirectTo="whats-new" />
              );
              void ack();
            }}
          />,
          {
            disableEscapeKeyDown: true,
            disableBackdropClick: true
          }
        );
      } catch {
        return;
      } finally {
        inFlightRef.current = false;
      }
    })();
  }, [
    app.isGatewayReady,
    app.token,
    version,
    app.needsOnboarding,
    isNudgePending,
    app.settings?.showTour
  ]);

  return null;
});
