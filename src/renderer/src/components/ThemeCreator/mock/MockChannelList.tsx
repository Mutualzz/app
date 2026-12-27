import { ChannelIcon } from "@components/Channel/ChannelIcon";
import { nameClipCss } from "@components/User/UserDisplayName";
import { IconButton } from "@components/IconButton";
import { UnreadIndicator } from "@components/UnreadIndicator";
import { formatVoiceElapsed } from "@mutualzz/client";
import { type ColorLike, resolveWallpaperDivider } from "@mutualzz/ui-core";
import { IconSlot, Paper, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  CaretDownIcon,
  CaretRightIcon,
  CubeIcon,
  GearIcon,
  HashIcon,
  UserPlusIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { PreviewAvatar, PreviewName } from "./MockParts";
import { MOCK_MEMBER_NAME_COLOR } from "./mockData";
import type { PreviewChannelRow } from "./usePreviewData";

const MOCK_VOICE_ELAPSED_MS = 754_000;

const MockNavRow = ({
  icon,
  label,
  active
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
}) => {
  const { theme } = useTheme();

  return (
    <Stack ml={1.5} mr={2.5} px={1.5} direction="column">
      <Paper
        width="100%"
        direction="row"
        alignItems="center"
        borderRadius={6}
        px={1.5}
        py={0.5}
        minHeight={24}
        justifyContent="space-between"
        variant={active ? "soft" : "plain"}
        color={active ? theme.typography.colors.primary : undefined}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          flex={1}
          minWidth={0}
        >
          <IconSlot size={14}>{icon}</IconSlot>
          <Typography
            level="label-sm"
            textColor="secondary"
            weight={active ? 700 : 600}
            css={{ minWidth: 0 }}
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
          >
            {label}
          </Typography>
        </Stack>
      </Paper>
    </Stack>
  );
};

const MockChannelRow = ({ row }: { row: PreviewChannelRow }) => {
  const { theme } = useTheme();
  const elapsed =
    row.voiceMembers.length > 0
      ? formatVoiceElapsed(MOCK_VOICE_ELAPSED_MS)
      : null;
  const hasTrailingContent =
    !!elapsed || row.mentionCount > 0 || (row.unread && !row.active);

  return (
    <div style={{ marginTop: row.category ? "1rem" : "0.375rem" }}>
      <Stack
        ml={row.category ? 1 : row.nested ? 2 : 1.5}
        mr={row.category ? 1 : 2.5}
        px={row.category ? 1 : 1.5}
        borderTopLeftRadius={6}
        borderBottomLeftRadius={6}
        direction="column"
      >
        <Paper
          width="100%"
          direction="row"
          height="100%"
          alignItems="center"
          borderRadius={6}
          px={row.category ? 1 : 1.5}
          py={row.category ? 0 : 1}
          minHeight={row.category ? undefined : 28}
          justifyContent="space-between"
          variant={row.active ? "soft" : "plain"}
          color={row.active ? theme.typography.colors.primary : undefined}
        >
          <Stack
            direction="row"
            alignItems="center"
            spacing={row.category ? 1 : 1.5}
            flex={1}
            minWidth={0}
          >
            {!row.category && (
              <IconSlot size={16}>
                <ChannelIcon type={row.type} />
              </IconSlot>
            )}
            <Typography
              level={row.category ? "label-xs" : "label-sm"}
              textColor="secondary"
              weight={row.category ? 400 : row.unread || row.active ? 700 : 600}
              letterSpacing={row.category ? 0.5 : 0}
              css={{ minWidth: 0 }}
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {row.name}
            </Typography>
            {row.category && (
              <IconSlot size={12}>
                <CaretRightIcon color={theme.typography.colors.secondary} />
              </IconSlot>
            )}
          </Stack>

          {!row.category && (
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.5}
              justifyContent="flex-end"
              css={{ minWidth: hasTrailingContent ? undefined : "2.5rem" }}
            >
              {elapsed && (
                <Typography
                  level="label-xs"
                  textColor="muted"
                  css={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}
                >
                  {elapsed}
                </Typography>
              )}
              <UnreadIndicator
                mentionCount={row.mentionCount}
                unread={row.unread && !row.active}
              />
            </Stack>
          )}
        </Paper>

        {row.voiceMembers.length > 0 && (
          <Stack mt={1.25} spacing={0.125} pl={2} direction="column">
            {row.voiceMembers.map((voiceMember) => {
              const nameColor = (voiceMember.person.roleColor ??
                MOCK_MEMBER_NAME_COLOR) as ColorLike;

              return (
                <Paper
                  key={voiceMember.person.key}
                  width="100%"
                  direction="row"
                  variant="plain"
                  borderRadius={8}
                  alignItems="center"
                  height={32}
                  px={1}
                  justifyContent="space-between"
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1.75}
                    flex={1}
                    minWidth={0}
                  >
                    <PreviewAvatar
                      person={voiceMember.person}
                      size={24}
                      speaking={voiceMember.speaking}
                    />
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
                        person={voiceMember.person}
                        fallbackColor={String(nameColor)}
                      />
                    </Typography>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Stack>
    </div>
  );
};

interface Props {
  embossed: boolean;
  spaceName: string;
  channelRows: PreviewChannelRow[];
}

export const MockChannelList = ({
  embossed,
  spaceName,
  channelRows
}: Props) => {
  const { t: tSpace } = useTranslation("space");
  const { theme } = useTheme();
  const surfaceVariant = embossed ? "elevation" : "outlined";

  return (
    <Paper
      surfaceRole="chrome"
      variant={surfaceVariant}
      elevation={0}
      borderRight="0 !important"
      borderBottom="0 !important"
      borderTopLeftRadius="0.75rem"
      direction="column"
      width="100%"
    >
      <Paper
        variant="plain"
        elevation={0}
        borderLeft="0 !important"
        borderRight="0 !important"
        borderTop="0 !important"
        width="100%"
        maxHeight="2.95rem"
        height="100%"
        direction="row"
        alignItems="center"
        p={2.5}
        justifyContent="space-between"
        css={{
          background: "transparent",
          ...(theme.backgroundImageUrl
            ? { borderBottom: `1px solid ${resolveWallpaperDivider(theme)}` }
            : null)
        }}
        minWidth={0}
      >
        <Typography
          level="label-sm"
          weight="bold"
          whiteSpace="nowrap"
          textOverflow="ellipsis"
          overflow="hidden"
          flex={1}
          minWidth={0}
        >
          {spaceName}
        </Typography>

        <Stack
          direction="row"
          alignItems="center"
          spacing={0.25}
          flexShrink={0}
          justifyContent="flex-end"
          flexWrap="nowrap"
        >
          <IconButton size={12}>
            <GearIcon weight="fill" />
          </IconButton>
          <IconButton size={12}>
            <UserPlusIcon weight="fill" />
          </IconButton>
          <IconButton size={12}>
            <CaretDownIcon weight="bold" />
          </IconButton>
        </Stack>
      </Paper>

      <Stack direction="column" pt={1.25} pb={0.5} css={{ gap: "0.375rem" }}>
        <MockNavRow
          icon={<HashIcon weight="fill" />}
          label={tSpace("sidebar.channels")}
          active
        />
        <MockNavRow
          icon={<CubeIcon weight="fill" />}
          label={tSpace("sidebar.bridges")}
          active={false}
        />
      </Stack>

      <Stack
        flex={1}
        height="100%"
        direction="column"
        pt="2.5rem"
        pb="2.5rem"
        css={{ overflowX: "hidden" }}
      >
        {channelRows.map((row) => (
          <MockChannelRow key={row.id} row={row} />
        ))}
      </Stack>
    </Paper>
  );
};
