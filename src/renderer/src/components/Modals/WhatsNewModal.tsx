import { Button } from "@components/Button";
import { ChangelogDetail } from "@components/Changelog/ChangelogDetail";
import { Paper } from "@components/Paper";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APIChangelog, ChangelogPlatform } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

export const WHATS_NEW_MODAL_ID = "whats-new";

interface WhatsNewModalProps {
  changelog: APIChangelog;
  platforms?: ChangelogPlatform[];
  missedCount?: number;
  onAck?: () => Promise<void> | void;
  onSeeAll?: () => void;
}

export const WhatsNewModal = observer(
  ({
    changelog,
    platforms,
    missedCount = 0,
    onAck,
    onSeeAll
  }: WhatsNewModalProps) => {
    const { t } = useTranslation("common");
    const app = useAppStore();
    const { closeModal } = useModal();

    const handleAck = async () => {
      await onAck?.();
      closeModal(WHATS_NEW_MODAL_ID);
    };

    const handleSeeAll = () => {
      closeModal(WHATS_NEW_MODAL_ID);
      onSeeAll?.();
    };

    return (
      <Paper
        surfaceRole="modal"
        p={0}
        overflow="hidden"
        maxWidth={600}
        width="100%"
        direction="column"
        borderRadius={20}
        elevation={app.settings?.preferEmbossed ? 5 : 3}
        color="neutral"
      >
        <ChangelogDetail
          changelog={changelog}
          badgeLabel={t("whatsNew.title")}
          platforms={platforms}
          bodyMaxHeight={360}
          footer={
            <Stack direction="column" flex={1}>
              {onSeeAll && (
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent={
                    missedCount > 0 ? "space-between" : "flex-end"
                  }
                  spacing={1}
                  mt={1.5}
                >
                  {missedCount > 0 && (
                    <Typography level="body-sm" textColor="muted">
                      {t("whatsNew.missed", { count: missedCount })}
                    </Typography>
                  )}
                  <Button
                    size="sm"
                    variant="plain"
                    endDecorator={<ArrowRightIcon />}
                    onClick={handleSeeAll}
                  >
                    {t("whatsNew.seeAll")}
                  </Button>
                </Stack>
              )}
              <Button
                variant="solid"
                color="primary"
                expand
                size="lg"
                onClick={() => void handleAck()}
                css={{
                  marginTop: 14,
                  minHeight: 46,
                  borderRadius: 12,
                  fontWeight: 700
                }}
              >
                {t("gotIt")}
              </Button>
            </Stack>
          }
        />
      </Paper>
    );
  }
);
