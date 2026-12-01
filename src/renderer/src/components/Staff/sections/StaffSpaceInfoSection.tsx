import { Button } from "@components/Button";
import { BitField, canSpaceUseVanity, spaceFlags } from "@mutualzz/bitfield";
import type { APIStaffSpace } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import { useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

interface Props {
  space: APIStaffSpace;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" justifyContent="space-between">
      <Typography level="body-sm" textColor="muted">
        {label}
      </Typography>
      <Typography level="body-sm">{value}</Typography>
    </Stack>
  );
}

export const StaffSpaceInfoSection = ({ space }: Props) => {
  const navigate = useNavigate();
  const { t } = useTranslation("staff");
  const { t: tSpace } = useTranslation("space");
  const flags = BitField.fromString(spaceFlags, space.flags.toString());
  const ownerName =
    space.owner?.globalName || space.owner?.username || space.ownerId;
  const vanityUrl = space.vanityCode ? `/invite/${space.vanityCode}` : null;
  const vanityLabel = !vanityUrl
    ? t("space.info.none")
    : canSpaceUseVanity(space.flags)
      ? vanityUrl
      : t("space.info.vanityInactive", { url: vanityUrl });

  return (
    <Stack direction="column" spacing={2} maxWidth={480}>
      <Stack direction="column" spacing={0.75}>
        <Typography level="title-sm" fontWeight={600}>
          {t("space.info.details")}
        </Typography>
        <DetailRow label={t("space.info.spaceId")} value={space.id} />
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography level="body-sm" textColor="muted">
            {t("space.info.owner")}
          </Typography>
          <Button
            size="sm"
            variant="soft"
            onClick={() =>
              navigate({
                to: "/staff/users/$userId",
                params: { userId: space.ownerId }
              })
            }
          >
            {ownerName}
          </Button>
        </Stack>
        <DetailRow
          label={t("space.info.members")}
          value={space.memberCount.toLocaleString()}
        />
        <DetailRow
          label={t("user.info.created")}
          value={dayjs(space.createdAt).format("MMM D, YYYY h:mm A")}
        />
        <DetailRow label={tSpace("vanity.title")} value={vanityLabel} />
        <DetailRow
          label={t("space.info.lockedDown")}
          value={flags.has("Lockdown") ? t("user.info.yes") : t("user.info.no")}
        />
      </Stack>

      <Stack direction="column" spacing={0.75}>
        <Typography level="title-sm" fontWeight={600}>
          {t("space.info.description")}
        </Typography>
        <Typography
          level="body-sm"
          css={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
        >
          {space.description || t("space.info.none")}
        </Typography>
      </Stack>
    </Stack>
  );
};
