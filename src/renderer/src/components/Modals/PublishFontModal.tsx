import { Paper } from "@components/Paper";
import {
  DECLARABLE_FONT_LICENSES,
  useFontActions,
  type DeclarableFontLicense
} from "@components/FontPicker/useFonts";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APIFont, FontLicenseKind } from "@mutualzz/types";
import {
  Button,
  Checkbox,
  Option,
  Select,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const LICENSE_LABEL_KEYS = {
  unknown: "fonts.licenses.unknown",
  ofl: "fonts.licenses.ofl",
  apache: "fonts.licenses.apache",
  ufl: "fonts.licenses.ufl",
  cc0: "fonts.licenses.cc0",
  owned: "fonts.licenses.owned"
} as const satisfies Record<FontLicenseKind, string>;

interface Props {
  font: APIFont;
}

export const PublishFontModal = observer(({ font }: Props) => {
  const app = useAppStore();
  const { closeModal } = useModal();
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { publish } = useFontActions();

  const detected = font.licenseKind !== "unknown" && !font.licenseDeclared;
  const [licenseKind, setLicenseKind] = useState<DeclarableFontLicense | null>(
    font.licenseDeclared && font.licenseKind !== "unknown"
      ? font.licenseKind
      : null
  );
  const [confirmRights, setConfirmRights] = useState(false);
  const [pending, setPending] = useState(false);

  const canPublish = detected || (!!licenseKind && confirmRights);

  const submit = async () => {
    setPending(true);
    try {
      await publish(
        font.id,
        detected || !licenseKind
          ? undefined
          : { licenseKind, confirmRights: true }
      );
      toast.success(t("fonts.publish.success"));
      closeModal();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("fonts.publish.failed")
      );
      setPending(false);
    }
  };

  return (
    <Paper
      elevation={app.settings?.preferEmbossed ? 5 : 1}
      p={5}
      borderRadius={12}
      direction="column"
      width="min(440px, 90vw)"
    >
      <Typography level="h5" fontWeight="bold" marginBottom={2}>
        {t("fonts.publish.title", { name: font.displayName })}
      </Typography>
      <Typography mb={2}>{t("fonts.publish.description")}</Typography>

      {detected ? (
        <Typography mb={2.5}>
          {t("fonts.publish.detected", {
            license: t(LICENSE_LABEL_KEYS[font.licenseKind])
          })}
        </Typography>
      ) : (
        <Stack direction="column" spacing={1.5} mb={2.5}>
          <Typography level="body-sm">
            {t("fonts.publish.notDetected")}
          </Typography>
          <Select
            value={licenseKind ?? ""}
            placeholder={t("fonts.publish.licensePlaceholder")}
            onValueChange={(value) =>
              setLicenseKind(value as DeclarableFontLicense)
            }
          >
            {DECLARABLE_FONT_LICENSES.map((license) => (
              <Option key={license} value={license}>
                {t(LICENSE_LABEL_KEYS[license])}
              </Option>
            ))}
          </Select>
          <Checkbox
            checked={confirmRights}
            onChange={() => setConfirmRights(!confirmRights)}
            label={t("fonts.publish.confirmRights")}
          />
        </Stack>
      )}

      <Stack spacing={1.25} direction="row">
        <Button
          color="neutral"
          expand
          size="lg"
          onClick={() => closeModal()}
          disabled={pending}
        >
          {tCommon("cancel")}
        </Button>
        <Button
          color="primary"
          expand
          size="lg"
          loading={pending}
          disabled={!canPublish}
          onClick={submit}
        >
          {t("fonts.publish.action")}
        </Button>
      </Stack>
    </Paper>
  );
});

export { LICENSE_LABEL_KEYS };
