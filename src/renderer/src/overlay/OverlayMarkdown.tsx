import { Blockquote } from "@components/Markdown/components/Blockquote";
import { TextAnimation } from "@components/Markdown/components/TextAnimation";
import { MarkdownColorText } from "@components/Markdown/MarkdownRenderer/MarkdownColorText";
import type { MarkdownTextAnimation } from "@mutualzz/types";
import { type ColorLike, formatColor } from "@mutualzz/ui-core";
import { Box, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  formatAbsoluteTimestamp,
  formatRelativeTimestamp
} from "@utils/formatTimestamp";
import parse, {
  type DOMNode,
  domToReact,
  type HTMLReactParserOptions
} from "html-react-parser";
import { type ReactNode, useMemo, useState } from "react";
import type { OverlayChatLookups } from "./types";

const EMOJI_SIZE = "1.2em";

function OverlayPill({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <Stack
      inline
      spacing={0.5}
      px={0.75}
      alignItems="center"
      css={{
        background: `${theme.colors.info}22`,
        borderRadius: 4,
        userSelect: "none",
        verticalAlign: -2.5,
        overflow: "hidden"
      }}
    >
      {children}
    </Stack>
  );
}

function OverlaySpoiler({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const [revealed, setRevealed] = useState(false);
  return (
    <span
      onClick={() => setRevealed(true)}
      css={{
        display: "inline-block",
        borderRadius: 4,
        padding: `0 ${theme.spacing(0.25)}`,
        cursor: revealed ? "text" : "pointer",
        color: revealed ? "inherit" : "transparent",
        background: revealed
          ? formatColor(theme.typography.colors.muted, {
              alpha: 20,
              format: "hexa"
            })
          : formatColor(theme.typography.colors.muted, { format: "hexa" }),
        "& img": { opacity: revealed ? 1 : 0 }
      }}
    >
      {children}
    </span>
  );
}

function OverlayTimestamp({
  raw,
  lookups,
  locale
}: {
  raw: string;
  lookups: OverlayChatLookups;
  locale: string;
}) {
  const { theme } = useTheme();
  const timestamp = lookups.timestamps[raw];
  if (!timestamp) return <span>{raw}</span>;

  return (
    <span
      css={{
        background: formatColor(theme.typography.colors.muted, {
          alpha: 20,
          format: "hexa"
        }),
        borderRadius: 4,
        padding: "0 0.2em"
      }}
    >
      {timestamp.style === "R"
        ? formatRelativeTimestamp(timestamp.seconds, Date.now(), locale)
        : formatAbsoluteTimestamp(timestamp.seconds, timestamp.style, locale)}
    </span>
  );
}

function childrenOf(domNode: { children?: unknown }) {
  return (domNode.children ?? []) as DOMNode[];
}

export function OverlayMarkdown({
  html,
  lookups,
  locale
}: {
  html: string;
  lookups: OverlayChatLookups;
  locale: string;
}) {
  const { theme } = useTheme();

  const content = useMemo(() => {
    const options: HTMLReactParserOptions = {
      replace: (domNode) => {
        if (domNode.type !== "tag") return undefined;
        const children = () => domToReact(childrenOf(domNode), options);

        switch (domNode.name) {
          case "h1":
          case "h2":
          case "h3":
            return (
              <Typography
                level={
                  domNode.name === "h1"
                    ? "h3"
                    : domNode.name === "h2"
                      ? "h4"
                      : "h5"
                }
                fontWeight="bold"
                display="block"
              >
                {children()}
              </Typography>
            );
          case "p":
            return (
              <Typography
                whiteSpace="pre-wrap"
                fontSize="inherit"
                display="block"
              >
                {children()}
              </Typography>
            );
          case "small":
            return (
              <Typography
                whiteSpace="pre-wrap"
                display="block"
                fontSize="0.8em"
                textColor="muted"
              >
                {children()}
              </Typography>
            );
          case "blockquote":
            return <Blockquote>{children()}</Blockquote>;
          case "strong":
            return (
              <Typography fontSize="inherit" fontWeight="bold">
                {children()}
              </Typography>
            );
          case "em":
            return (
              <Typography fontSize="inherit" fontStyle="italic">
                {children()}
              </Typography>
            );
          case "del":
          case "s":
            return (
              <Typography fontSize="inherit" textDecoration="line-through">
                {children()}
              </Typography>
            );
          case "u":
            return (
              <Typography fontSize="inherit" textDecoration="underline">
                {children()}
              </Typography>
            );
          case "spoiler":
            return <OverlaySpoiler>{children()}</OverlaySpoiler>;
          case "span": {
            const animation = domNode.attribs?.["data-markdown-anim"];
            if (animation)
              return (
                <TextAnimation animation={animation as MarkdownTextAnimation}>
                  {children()}
                </TextAnimation>
              );
            const hex = domNode.attribs?.["data-markdown-color"];
            if (hex)
              return (
                <MarkdownColorText
                  hex={hex}
                  whiteSpace="pre-wrap"
                  typographyProps={{}}
                >
                  {children()}
                </MarkdownColorText>
              );
            if (domNode.attribs?.["data-markdown-effect"])
              return <>{children()}</>;
            return undefined;
          }
          case "emoji": {
            const url = domNode.attribs?.["data-url"];
            const unicode = domNode.attribs?.["data-unicode"];
            const name = domNode.attribs?.["data-name"];
            if (!url) return <>{unicode}</>;
            return (
              <img
                src={url}
                alt={unicode || name}
                draggable={false}
                style={{
                  width: EMOJI_SIZE,
                  height: EMOJI_SIZE,
                  verticalAlign: -4
                }}
              />
            );
          }
          case "customemoji":
            return (
              <img
                src={domNode.attribs?.["data-url"]}
                alt={`:${domNode.attribs?.["data-name"] ?? ""}:`}
                draggable={false}
                style={{
                  width: EMOJI_SIZE,
                  height: EMOJI_SIZE,
                  verticalAlign: -4,
                  objectFit: "contain"
                }}
              />
            );
          case "pendingemoji":
            return (
              <span
                style={{
                  display: "inline-block",
                  width: EMOJI_SIZE,
                  height: EMOJI_SIZE
                }}
              />
            );
          case "channellink": {
            const name = lookups.channels[domNode.attribs?.["data-id"] ?? ""];
            return (
              <OverlayPill>
                <Typography lineHeight={1}>#{name ?? "…"}</Typography>
              </OverlayPill>
            );
          }
          case "commandmention":
            return (
              <OverlayPill>
                <Typography lineHeight={1}>
                  /{domNode.attribs?.["data-name"]}
                </Typography>
              </OverlayPill>
            );
          case "timestamp":
            return (
              <OverlayTimestamp
                raw={domNode.attribs?.["data-raw"] ?? ""}
                lookups={lookups}
                locale={locale}
              />
            );
          case "mention": {
            const type = domNode.attribs?.["data-type"];
            const id = domNode.attribs?.["data-id"] ?? "";
            if (type === "user") {
              const person = lookups.users[id];
              return (
                <OverlayPill>
                  <Typography
                    lineHeight={1}
                    textColor={
                      person
                        ? ((person.color as ColorLike | null) ?? undefined)
                        : "secondary"
                    }
                  >
                    @{person?.name ?? lookups.unknownUser}
                  </Typography>
                </OverlayPill>
              );
            }
            if (type === "role") {
              const role = lookups.roles[id];
              return (
                <OverlayPill>
                  <Typography
                    lineHeight={1}
                    textColor={
                      role
                        ? ((role.color as ColorLike | null) ?? undefined)
                        : "secondary"
                    }
                  >
                    @{role?.name ?? lookups.unknownRole}
                  </Typography>
                </OverlayPill>
              );
            }
            if (type === "here" || type === "everyone")
              return (
                <OverlayPill>
                  <Typography lineHeight={1}>@{type}</Typography>
                </OverlayPill>
              );
            return null;
          }
          case "a":
            return (
              <Typography
                fontSize="inherit"
                css={{ color: String(theme.colors.info) }}
              >
                {children()}
              </Typography>
            );
          case "ul":
          case "ol": {
            const ListTag = domNode.name;
            return (
              <ListTag
                style={{
                  margin: "0.5em 0",
                  paddingLeft: "1.5em",
                  listStyleType: ListTag === "ul" ? "disc" : "decimal",
                  listStylePosition: "outside"
                }}
              >
                {children()}
              </ListTag>
            );
          }
          case "li":
            return (
              <li style={{ marginBottom: "0.35em" }}>
                <Typography fontSize="inherit">{children()}</Typography>
              </li>
            );
          case "pre":
            return (
              <pre
                css={{
                  margin: 0,
                  padding: theme.spacing(1.5),
                  borderRadius: 6,
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  fontFamily: "monospace",
                  fontSize: "0.85em",
                  background: formatColor(theme.typography.colors.muted, {
                    alpha: 15,
                    format: "hexa"
                  })
                }}
              >
                {children()}
              </pre>
            );
          case "br":
            return <br />;
          default:
            return undefined;
        }
      }
    };
    return parse(html, options);
  }, [html, lookups, locale, theme]);

  return (
    <Box css={{ wordBreak: "break-word", overflowWrap: "anywhere" }}>
      {content}
    </Box>
  );
}
