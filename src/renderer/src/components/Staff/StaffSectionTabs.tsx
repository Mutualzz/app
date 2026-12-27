import { Button } from "@components/Button";
import { Stack } from "@mutualzz/ui-web";
import {
  ClipboardTextIcon,
  ClockCounterClockwiseIcon,
  DevicesIcon,
  GearIcon,
  type Icon,
  InfoIcon,
  NotePencilIcon,
  ShieldIcon,
  WarningIcon
} from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { staffSectionTitleKeys, type StaffSection } from "./staffSections";

interface Props<Section extends StaffSection> {
  sections: readonly Section[];
  section: Section;
  onSectionChange: (section: Section) => void;
}

const sectionIcons: Record<StaffSection, Icon> = {
  info: InfoIcon,
  flags: ShieldIcon,
  actions: GearIcon,
  sessions: DevicesIcon,
  notes: NotePencilIcon,
  reports: WarningIcon,
  audit: ClockCounterClockwiseIcon,
  spaceLog: ClipboardTextIcon
};

export const StaffSectionTabs = <Section extends StaffSection>({
  sections,
  section,
  onSectionChange
}: Props<Section>) => {
  const { t } = useTranslation("staff");

  return (
    <Stack direction="row" spacing={1} flexWrap="wrap">
      {sections.map((item) => {
        const SectionIcon: Icon = sectionIcons[item];
        const active = item === section;

        return (
          <Button
            key={item}
            size="sm"
            variant={active ? "soft" : "plain"}
            color={active ? "primary" : "neutral"}
            aria-pressed={active}
            startDecorator={
              <SectionIcon weight={active ? "fill" : "regular"} />
            }
            onClick={() => onSectionChange(item)}
          >
            {t(staffSectionTitleKeys[item])}
          </Button>
        );
      })}
    </Stack>
  );
};
