import type { DefaultAvatarState } from "@components/Avatar/useDefaultAvatar";
import { Checkbox, InputColor, Stack } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";

interface Props {
  defaults: DefaultAvatarState;
  align?: "center" | "stretch";
  direction?: "row" | "column";
}

export const AvatarDefaultColorControls = observer(
  ({ defaults, align = "center", direction = "column" }: Props) => {
    const { t } = useTranslation("settings");

    return (
      <Stack
        direction={direction}
        spacing={1.25}
        alignItems={direction === "row" ? "center" : align}
      >
        <Checkbox
          value={!!defaults.customColor}
          onChange={defaults.toggleCustomColor}
          label={t("profile.avatar.presets.customColor")}
        />
        {defaults.customColor && (
          <InputColor
            value={defaults.customColor}
            onChange={(color) => defaults.setCustomColor(color)}
            showRandom
          />
        )}
      </Stack>
    );
  }
);
