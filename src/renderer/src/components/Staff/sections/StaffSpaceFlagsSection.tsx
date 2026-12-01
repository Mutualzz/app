import { useAppStore } from "@hooks/useStores";
import {
  BitField,
  spaceFlags,
  staffToggleableSpaceFlags,
  type StaffToggleableSpaceFlag
} from "@mutualzz/bitfield";
import type { APIStaffSpace } from "@mutualzz/types";
import { Checkbox, Stack, Typography } from "@mutualzz/ui-web";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  space: APIStaffSpace;
  onUpdated: (space: APIStaffSpace) => void;
}

export const StaffSpaceFlagsSection = observer(
  ({ space, onUpdated }: Props) => {
    const app = useAppStore();
    const { t } = useTranslation("staff");
    const flags = BitField.fromString(spaceFlags, space.flags.toString());

    const { mutate: setFlag, isPending: settingFlag } = useMutation({
      mutationKey: ["staff-set-space-flag", space.id],
      mutationFn: async ({
        flag,
        enabled
      }: {
        flag: StaffToggleableSpaceFlag;
        enabled: boolean;
      }) => {
        const ack = await app.gateway.setStaffSpaceFlag(
          space.id,
          flag,
          enabled
        );
        if (!ack.ok) throw new Error(ack.message);
        return ack;
      },
      onSuccess: (ack) => onUpdated({ ...space, flags: ack.flags }),
      onError: (error) => toast.error(error.message || t("spaces.updateError"))
    });

    return (
      <Stack direction="column" spacing={2} maxWidth={480}>
        <Stack direction="column" spacing={0.75}>
          <Typography level="title-sm" fontWeight={600}>
            {t("user.flags.current")}
          </Typography>
          <Typography level="body-sm" css={{ opacity: 0.75 }}>
            {flags.toArray().length
              ? flags.toArray().join(", ")
              : t("user.flags.none")}
          </Typography>
        </Stack>

        {app.account?.isFounder && (
          <Stack direction="column" spacing={0.75}>
            <Typography level="title-sm" fontWeight={600}>
              {t("user.flags.manage")}
            </Typography>
            <Stack direction="column" spacing={0.75}>
              {staffToggleableSpaceFlags.map((flag) => (
                <Checkbox
                  key={flag}
                  label={flag}
                  checked={flags.has(flag)}
                  disabled={settingFlag}
                  onChange={(event) =>
                    setFlag({ flag, enabled: event.target.checked })
                  }
                />
              ))}
            </Stack>
          </Stack>
        )}
      </Stack>
    );
  }
);
