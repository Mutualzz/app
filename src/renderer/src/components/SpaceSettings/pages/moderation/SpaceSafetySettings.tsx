import { RadioCard } from "@components/RadioCard";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { useAppStore } from "@hooks/useStores";
import { spaceVerificationLevels } from "@mutualzz/bitfield";
import type { APISpace, HttpException } from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { SpaceProfileField } from "../general/profile/SpaceProfileField";

interface Props {
  space: Space;
}

const VERIFICATION_LEVEL_KEYS = [
  { level: spaceVerificationLevels.None, key: "none" },
  { level: spaceVerificationLevels.VerifiedEmail, key: "verifiedEmail" },
  { level: spaceVerificationLevels.AccountAge, key: "accountAge" },
  { level: spaceVerificationLevels.MemberAge, key: "memberAge" }
] as const;

export const SpaceSafetySettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const [verificationLevel, setVerificationLevel] = useState(
    space.verificationLevel
  );

  const { mutate: saveSafety, isPending: saving } = useMutation({
    mutationFn: () =>
      app.rest.patch<APISpace, { verificationLevel: number }>(
        `/spaces/${space.id}`,
        { verificationLevel }
      ),
    onSuccess: (updated) => {
      space.update(updated);
      setVerificationLevel(updated.verificationLevel ?? 0);
      toast.success(t("profile.updatedSuccess"));
    },
    onError: (error: HttpException) =>
      toast.error(
        error.errors?.[0]?.message ?? error.message ?? t("profile.genericError")
      )
  });

  useSettingsDraft({
    dirty: verificationLevel !== space.verificationLevel,
    saving,
    onSave: saveSafety,
    onReset: () => setVerificationLevel(space.verificationLevel)
  });

  return (
    <Stack direction="column" spacing={4} maxWidth={640}>
      <SpaceProfileField
        label={t("safety.verificationLevel")}
        description={t("safety.verificationLevelDescription")}
      >
        <Stack
          direction="column"
          spacing={1.25}
          role="radiogroup"
          aria-label={t("safety.verificationLevel")}
        >
          {VERIFICATION_LEVEL_KEYS.map(({ level, key }) => (
            <RadioCard
              key={level}
              selected={verificationLevel === level}
              disabled={saving}
              onSelect={() => setVerificationLevel(level)}
              title={t(`safety.levels.${key}.title`)}
              description={t(`safety.levels.${key}.description`)}
            />
          ))}
        </Stack>
      </SpaceProfileField>
    </Stack>
  );
});
