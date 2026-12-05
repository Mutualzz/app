import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import {
  formatColor,
  mixTransparent,
  themeColorVar,
  typographyColorVar
} from "@mutualzz/ui-core";
import type { APIChangelog, ChangelogPlatform } from "@mutualzz/types";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { SparkleIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { ChangelogVersionPills } from "./ChangelogVersionPills";

interface ChangelogDetailProps {
  changelog: APIChangelog;
  badgeLabel?: string;
  platforms?: ChangelogPlatform[];
  bodyMaxHeight?: number;
  footer?: ReactNode;
}

const primarySoft = mixTransparent(themeColorVar("primary"), 12);
const dividerColor = mixTransparent(typographyColorVar("muted"), 14);

export const ChangelogDetail = ({
  changelog,
  badgeLabel,
  platforms,
  bodyMaxHeight,
  footer
}: ChangelogDetailProps) => {
  const { theme } = useTheme();
  const hasImage = Boolean(changelog.imageUrl);

  const heroFade = `linear-gradient(to top, ${formatColor(theme.colors.surface, { format: "hexa" })} 0%, ${formatColor(theme.colors.surface, { alpha: 55, format: "hexa" })} 42%, ${formatColor(theme.colors.surface, { alpha: 0, format: "hexa" })} 100%)`;

  const heading = (
    <Stack direction="column" alignItems="flex-start" spacing={1}>
      <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap">
        {badgeLabel ? (
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.5}
            px={1.1}
            py={0.4}
            borderRadius={999}
            css={{
              backgroundColor: primarySoft,
              border: `1px solid ${mixTransparent(themeColorVar("primary"), 26)}`,
              color: themeColorVar("primary"),
              backdropFilter: hasImage ? "blur(8px)" : undefined
            }}
          >
            <SparkleIcon size={13} weight="fill" />
            <Typography
              level="body-xs"
              fontWeight={700}
              css={{ color: "inherit", letterSpacing: "0.03em" }}
            >
              {badgeLabel}
            </Typography>
          </Stack>
        ) : null}

        <Typography level="body-xs" textColor="muted" fontWeight={500}>
          {dayjs(changelog.publishedAt).format("MMM D, YYYY")}
        </Typography>

        <ChangelogVersionPills
          changelog={changelog}
          platforms={platforms}
          blurred={hasImage}
        />
      </Stack>

      <Typography
        level="h4"
        fontWeight={700}
        css={{ lineHeight: 1.2, letterSpacing: "-0.02em" }}
      >
        {changelog.title}
      </Typography>
    </Stack>
  );

  return (
    <Stack direction="column" width="100%">
      {hasImage ? (
        <Stack
          width="100%"
          position="relative"
          overflow="hidden"
          css={{ flexShrink: 0 }}
        >
          <img
            src={changelog.imageUrl!}
            alt=""
            css={{
              display: "block",
              width: "100%",
              height: 280,
              objectFit: "cover"
            }}
          />
          <Stack
            position="absolute"
            left={0}
            right={0}
            bottom={0}
            height={140}
            css={{ background: heroFade, pointerEvents: "none" }}
          />
          <Stack
            position="absolute"
            left={0}
            right={0}
            bottom={0}
            px={3.25}
            pb={2.25}
          >
            {heading}
          </Stack>
        </Stack>
      ) : (
        <Stack
          width="100%"
          px={3.25}
          pt={3.25}
          pb={1}
          css={{
            flexShrink: 0,
            background: `radial-gradient(90% 120% at 12% -10%, ${primarySoft} 0%, transparent 58%), radial-gradient(70% 90% at 100% 0%, ${mixTransparent(themeColorVar("primary"), 8)} 0%, transparent 55%)`
          }}
        >
          {heading}
        </Stack>
      )}

      <Stack
        direction="column"
        spacing={2.25}
        px={3.25}
        pt={hasImage ? 0.5 : 1.75}
        pb={3}
      >
        <Stack
          maxHeight={bodyMaxHeight}
          overflow={bodyMaxHeight ? "auto" : undefined}
          direction="column"
          p={1.75}
          borderRadius={14}
          css={{
            width: "100%",
            backgroundColor: mixTransparent(themeColorVar("neutral"), 6),
            border: `1px solid ${dividerColor}`
          }}
        >
          <MarkdownRenderer value={changelog.body} />
        </Stack>

        {footer ? (
          <Stack pt={0.25} css={{ borderTop: `1px solid ${dividerColor}` }}>
            {footer}
          </Stack>
        ) : null}
      </Stack>
    </Stack>
  );
};
