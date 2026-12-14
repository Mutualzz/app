import { useSettings } from "@components/Settings/Settings.context";
import { SettingsIdentityCard } from "@components/Settings/SettingsIdentityCard";
import { SpaceIcon } from "@components/Space/SpaceIcon";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";

interface Props {
  space: Space;
}

export const SpaceSettingsIdentity = observer(({ space }: Props) => {
  const { categories, navigate } = useSettings();
  const canOpenProfile = categories.some((category) =>
    category.pages.some((page) => page.id === "overview")
  );

  return (
    <SettingsIdentityCard
      icon={<SpaceIcon space={space} size={44} />}
      title={space.name}
      onClick={canOpenProfile ? () => navigate("overview") : undefined}
    />
  );
});
