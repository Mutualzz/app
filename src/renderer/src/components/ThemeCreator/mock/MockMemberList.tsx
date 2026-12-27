import { ListSectionHeader } from "@components/ListSection";
import { nameClipCss } from "@components/User/UserDisplayName";
import type { ColorLike } from "@mutualzz/ui-core";
import {
  Box,
  IconSlot,
  Paper,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { CrownSimpleIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import { PreviewAvatar, PreviewName } from "./MockParts";
import { MOCK_MEMBER_NAME_COLOR } from "./mockData";
import type { PreviewPeople, PreviewPerson } from "./usePreviewData";

const isOnline = (person: PreviewPerson) =>
  person.status !== "offline" && person.status !== "invisible";

interface Props {
  embossed: boolean;
  people: PreviewPeople;
}

export const MockMemberList = ({ embossed, people }: Props) => {
  const { t: tChat } = useTranslation("chat");
  const { theme } = useTheme();

  const everyone = [people.alice, people.bob, people.charlie, people.dana];
  const memberGroups = [
    { key: "online" as const, members: everyone.filter(isOnline) },
    {
      key: "offline" as const,
      members: everyone.filter((person) => !isOnline(person))
    }
  ].filter((group) => group.members.length > 0);

  return (
    <Paper
      surfaceRole="chrome"
      variant={embossed ? "elevation" : "outlined"}
      elevation={0}
      direction="column"
      flex="0 0 240px"
      overflowX="hidden"
      borderTop="0 !important"
      borderRight="0 !important"
      borderBottom="0 !important"
    >
      {memberGroups.map((group) => (
        <Box key={group.key}>
          <Box pt={6} px={2}>
            <ListSectionHeader
              name={`${tChat(group.key)} - ${group.members.length}`}
              open
              onToggle={() => undefined}
            />
          </Box>
          <Stack direction="column" spacing={1.25} px={2}>
            {group.members.map((person) => {
              const nameColor = (person.roleColor ??
                MOCK_MEMBER_NAME_COLOR) as ColorLike;

              return (
                <Paper
                  key={person.key}
                  maxWidth={224}
                  variant="plain"
                  borderRadius={8}
                  direction="row"
                  alignItems="center"
                  spacing={1.75}
                  width="100%"
                  p={1}
                  css={{ opacity: isOnline(person) ? 1 : 0.5 }}
                >
                  <PreviewAvatar person={person} size={36} badge />
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                    minWidth={0}
                    flex={1}
                  >
                    <Typography
                      flex={1}
                      whiteSpace="nowrap"
                      overflow="hidden"
                      textOverflow="ellipsis"
                      css={nameClipCss}
                      level="label-sm"
                      textColor={nameColor}
                    >
                      <PreviewName
                        person={person}
                        fallbackColor={String(nameColor)}
                      />
                    </Typography>
                    {person.isOwner && (
                      <IconSlot size={14}>
                        <CrownSimpleIcon
                          weight="fill"
                          color={theme.colors.warning}
                        />
                      </IconSlot>
                    )}
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        </Box>
      ))}
    </Paper>
  );
};
