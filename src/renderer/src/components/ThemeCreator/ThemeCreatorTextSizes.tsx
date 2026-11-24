import {
  ProfileInspectorField,
  ProfileInspectorGroup
} from "@components/Profile/editor/ProfileInspectorField";
import { useAppStore } from "@hooks/useStores";
import { Slider } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import {
  readTextScale,
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  TEXT_SCALE_STEP,
  typographyGroups,
  type TypographyGroup
} from "./typographyGroups";

const groupOrder = Object.keys(typographyGroups) as TypographyGroup[];

export const ThemeCreatorTextSizes = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { values, setTextScale } = app.themeCreator;

  return (
    <ProfileInspectorGroup title={t("themeCreator.groups.textSizes")}>
      {groupOrder.map((group) => {
        const scale = readTextScale(values.typography.levels, group);

        return (
          <ProfileInspectorField
            key={group}
            label={t(`themeCreator.textSizes.${group}`)}
            hint={t(`themeCreator.textSizes.${group}Description`)}
            value={`${scale}%`}
            onReset={scale !== 100 ? () => setTextScale(group, 100) : undefined}
          >
            <Slider
              min={TEXT_SCALE_MIN}
              max={TEXT_SCALE_MAX}
              step={TEXT_SCALE_STEP}
              value={scale}
              onChange={(_, sliderValue) =>
                setTextScale(group, sliderValue as number)
              }
            />
          </ProfileInspectorField>
        );
      })}
    </ProfileInspectorGroup>
  );
});
