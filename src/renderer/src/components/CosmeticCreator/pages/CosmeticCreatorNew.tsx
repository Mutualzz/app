import { ProfileLeaveConfirm } from "@components/Profile/editor/ProfileLeaveConfirm";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { COSMETIC_TEMPLATES } from "@mutualzz/client";
import type { APICosmeticSpec } from "@mutualzz/types";
import { createDefaultSpec } from "@stores/CosmeticCreator.store";
import { Stack, Typography } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { CosmeticRow } from "../CosmeticRow";

export const CosmeticCreatorNew = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { openModal } = useModal();
  const creator = app.cosmeticCreator;
  const kind = creator.values.kind;
  const templates = COSMETIC_TEMPLATES.filter(
    (template) => template.kind === kind
  );

  const start = (template?: { name: string; spec: APICosmeticSpec }) => {
    const action = () => creator.startNew(kind, template);
    if (!creator.isDirty) {
      action();
      return;
    }
    openModal(
      "cosmetic-creator-discard",
      <ProfileLeaveConfirm onConfirm={action} />
    );
  };

  return (
    <Stack direction="column" spacing={3}>
      <Stack direction="column" spacing={1}>
        <Typography level="body-sm" textColor="muted">
          {t(`cosmeticCreator.kindText.${kind}.newHint`)}
        </Typography>
        <CosmeticRow
          name={t("cosmeticCreator.templates.blank")}
          detail={t(`cosmeticCreator.kindText.${kind}.blankDetail`)}
          kind={kind}
          spec={createDefaultSpec(kind)}
          selected={false}
          onSelect={() => start()}
        />
      </Stack>

      {templates.length > 0 && (
        <Stack direction="column" spacing={1}>
          <Typography level="label-xs" textColor="muted">
            {t("cosmeticCreator.templates.pride")}
          </Typography>
          {templates.map((template) => {
            const name = t(`cosmeticCreator.templates.${template.key}`);
            return (
              <CosmeticRow
                key={template.key}
                kind={kind}
                name={name}
                spec={template.spec}
                selected={false}
                onSelect={() => start({ name, spec: template.spec })}
              />
            );
          })}
        </Stack>
      )}
    </Stack>
  );
});
