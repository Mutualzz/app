import { SettingsCard } from "@components/Settings/SettingsCard";
import { SpaceAuditLogList } from "@components/SpaceAuditLog/SpaceAuditLogList";
import type { Space } from "@stores/objects/Space";

interface Props {
  space: Space;
}

export const SpaceAuditLogSettings = ({ space }: Props) => (
  <SettingsCard>
    <SpaceAuditLogList spaceId={space.id} />
  </SettingsCard>
);
