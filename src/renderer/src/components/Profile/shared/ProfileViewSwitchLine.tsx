import { SpaceIcon } from "@components/Space/SpaceIcon";
import { Link, Stack, Typography } from "@mutualzz/ui-web";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import type { ProfileView } from "./useSpaceProfileView";

interface Props {
  space: Space;
  value: ProfileView;
  onChange: (view: ProfileView) => void;
}

export const ProfileViewSwitchLine = observer(
  ({ space, value, onChange }: Props) => {
    const { t } = useTranslation("settings");
    const isSpaceView = value === "space";
    const switchTo = () => onChange(isSpaceView ? "main" : "space");

    return (
      <Stack direction="row" alignItems="center" spacing={0.5} minWidth={0}>
        {isSpaceView && <SpaceIcon space={space} size={14} />}
        <Typography level="body-xs" textColor="muted">
          {isSpaceView
            ? t("profile.spaceProfile.title")
            : t("profile.spaceProfile.mainProfile")}
        </Typography>
        <Typography level="body-xs" textColor="muted">
          ·
        </Typography>
        <Link
          level="body-xs"
          textColor="accent"
          role="button"
          tabIndex={0}
          onClick={switchTo}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            switchTo();
          }}
        >
          {isSpaceView
            ? t("profile.spaceProfile.showMain")
            : t("profile.spaceProfile.showSpace")}
        </Link>
      </Stack>
    );
  }
);
