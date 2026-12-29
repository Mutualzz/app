import { Link } from "@components/Link";
import { Box, Typography } from "@mutualzz/ui-web";
import parse, {
  domToReact,
  type HTMLReactParserOptions
} from "html-react-parser";
import { useEffect, useMemo, useState } from "react";
import { Blockquote } from "../components/Blockquote";
import { Emoji } from "../components/emoji/Emoji";
import { CustomEmoji } from "../components/emoji/CustomEmoji";
import { Spoiler } from "../components/Spoiler";
import { CodeBlock } from "../components/CodeBlock";

import type { MarkdownRendererProps } from "./MarkdownRenderer.types";
import {
  type DisplayNameEffect,
  type MarkdownTextAnimation,
  type MentionType
} from "@mutualzz/types";
import { UserMention } from "@components/Markdown/components/mention/UserMention";
import { RoleMention } from "@components/Markdown/components/mention/RoleMention";
import { DefaultMention } from "@components/Markdown/components/mention/DefaultMention";
import { isEmojiOnlyMessage } from "@utils/emojis/isEmojiOnlyMessage";
import { TextEffect } from "../components/TextEffect";
import { TextAnimation } from "../components/TextAnimation";
import { Timestamp } from "../components/Timestamp";
import { CommandMention } from "../components/mention/CommandMention";
import { ChannelLink } from "../components/mention/ChannelLink";
import { AppLink } from "../components/mention/AppLink";
import {
  MarkdownChannelContext,
  MarkdownSpaceContext
} from "./MarkdownSpace.context";
import { MarkdownColorText } from "./MarkdownColorText";
import { parseAppUrl } from "@utils/appUrl";
import { ESCAPED_LINK_ATTRIBUTE } from "@mutualzz/client";
import { getMarkdown } from "./markdownParser";

const collectNodeText = (nodes: any[]): string =>
  nodes
    .map((node) =>
      node.type === "text"
        ? (node.data ?? "")
        : collectNodeText(node.children ?? [])
    )
    .join("");

export const MarkdownRenderer = ({
  textColor = "primary",
  enlargeEmojiOnly = true,
  level,
  value,
  spaceId,
  channelId,
  role = "chat",
  ...props
}: MarkdownRendererProps) => {
  const [resolved, setResolved] = useState<{
    value: string;
    html: string;
  } | null>(null);

  const rendered = useMemo(() => {
    const env: { hasPendingEmoji?: boolean } = {};
    return { html: getMarkdown(role).render(value, env), env };
  }, [value, role]);

  useEffect(() => {
    if (!rendered.env.hasPendingEmoji) return;

    let cancelled = false;
    void getMarkdown(role)
      .renderAsync(value)
      .then((html) => {
        if (!cancelled) setResolved({ value, html });
      });
    return () => {
      cancelled = true;
    };
  }, [rendered, value, role]);

  const html = resolved?.value === value ? resolved.html : rendered.html;
  const isInline = role !== "chat" && role !== "profile";
  const whiteSpace = isInline ? "inherit" : "pre-wrap";

  const content = useMemo(() => {
    const emojiOnly = !isInline && isEmojiOnlyMessage(value, enlargeEmojiOnly);

    const options: HTMLReactParserOptions = {
      replace: (domNode) => {
        if (domNode.type !== "tag") return undefined;

        switch (domNode.name) {
          case "h1": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Typography
                level="h3"
                fontWeight="bold"
                display="block"
                textColor={textColor}
                {...props}
              >
                {children}
              </Typography>
            );
          }
          case "h2": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Typography
                level="h4"
                fontWeight="bold"
                display="block"
                textColor={textColor}
                {...props}
              >
                {children}
              </Typography>
            );
          }
          case "p": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            if (isInline) return <>{children} </>;
            return (
              <Typography
                whiteSpace={whiteSpace}
                fontSize={level ? undefined : "inherit"}
                display="block"
                level={level}
                textColor={textColor}
                {...props}
              >
                {children}
              </Typography>
            );
          }
          case "h3": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Typography
                level="h5"
                fontWeight="bold"
                display="block"
                textColor={textColor}
                {...props}
              >
                {children}
              </Typography>
            );
          }
          case "small": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Typography
                whiteSpace={whiteSpace}
                display="block"
                {...props}
                fontSize="0.8em"
                textColor="muted"
              >
                {children}
              </Typography>
            );
          }
          case "blockquote": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return <Blockquote>{children}</Blockquote>;
          }
          case "strong": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Typography
                whiteSpace={whiteSpace}
                fontSize={level ? undefined : "inherit"}
                level={level}
                textColor={textColor}
                {...props}
                fontWeight="bold"
              >
                {children}
              </Typography>
            );
          }
          case "em": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Typography
                whiteSpace={whiteSpace}
                level={level}
                textColor={textColor}
                {...props}
                fontStyle="italic"
                fontSize={level ? undefined : "inherit"}
              >
                {children}
              </Typography>
            );
          }
          case "del":
          case "s": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Typography
                whiteSpace={whiteSpace}
                level={level}
                textColor={textColor}
                {...props}
                fontSize={level ? undefined : "inherit"}
                textDecoration="line-through"
              >
                {children}
              </Typography>
            );
          }
          case "u": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Typography
                whiteSpace={whiteSpace}
                level={level}
                textColor={textColor}
                fontSize={level ? undefined : "inherit"}
                {...props}
                textDecoration="underline"
              >
                {children}
              </Typography>
            );
          }
          case "spoiler": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return <Spoiler>{children}</Spoiler>;
          }
          case "span": {
            const animation = domNode.attribs?.["data-markdown-anim"];
            if (animation) {
              const animationChildren = domToReact(
                (domNode.children ?? []) as any,
                options
              );
              return (
                <TextAnimation animation={animation as MarkdownTextAnimation}>
                  {animationChildren}
                </TextAnimation>
              );
            }

            const effect = domNode.attribs?.["data-markdown-effect"];
            if (effect) {
              const effectChildren = domToReact(
                (domNode.children ?? []) as any,
                options
              );
              return (
                <TextEffect effect={effect as DisplayNameEffect}>
                  {effectChildren}
                </TextEffect>
              );
            }

            const hex = domNode.attribs?.["data-markdown-color"];
            if (!hex) return undefined;

            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );

            return (
              <MarkdownColorText
                hex={hex}
                whiteSpace={whiteSpace}
                level={level}
                typographyProps={props}
              >
                {children}
              </MarkdownColorText>
            );
          }
          case "emoji": {
            const {
              ["data-name"]: name,
              ["data-url"]: url,
              ["data-unicode"]: unicode
            } = domNode.attribs ?? {};

            return (
              <Emoji
                isEmojiOnly={emojiOnly}
                url={url}
                unicode={unicode}
                name={name}
              />
            );
          }
          case "customemoji": {
            const {
              ["data-name"]: name,
              ["data-url"]: url,
              ["data-id"]: id,
              ["data-animated"]: animated
            } = domNode.attribs ?? {};

            return (
              <CustomEmoji
                isEmojiOnly={emojiOnly}
                url={url}
                name={name}
                id={id}
                animated={animated === "true"}
              />
            );
          }
          case "pendingemoji":
            return (
              <span
                style={{
                  display: "inline-block",
                  width: emojiOnly ? "2.25em" : "1.2em",
                  height: emojiOnly ? "2.25em" : "1.2em",
                  verticalAlign: emojiOnly ? "middle" : -4
                }}
              />
            );
          case "channellink":
            return (
              <ChannelLink channelId={domNode.attribs?.["data-id"] ?? ""} />
            );
          case "commandmention":
            return (
              <CommandMention
                name={domNode.attribs?.["data-name"] ?? ""}
                commandId={domNode.attribs?.["data-id"] ?? ""}
              />
            );
          case "timestamp":
            return <Timestamp raw={domNode.attribs?.["data-raw"] ?? ""} />;
          case "mention": {
            const { ["data-type"]: mType, ["data-id"]: mId } =
              domNode.attribs ?? {};
            const type = mType as MentionType | undefined;
            const id = mId ?? "";

            if (role === "channel" && (type === "here" || type === "everyone"))
              return <>{`@${type}`}</>;

            switch (type) {
              case "user":
                return <UserMention userId={id} />;
              case "role":
                return <RoleMention roleId={id} />;
              case "here":
              case "everyone":
                return <DefaultMention mentionId={id} />;
              default:
                return null;
            }
          }
          case "a": {
            const attributes = (domNode as any).attribs ?? {};
            const href = attributes.href;
            const appLink = attributes[ESCAPED_LINK_ATTRIBUTE]
              ? null
              : parseAppUrl(href ?? "");
            if (appLink && collectNodeText(domNode.children ?? []) === href)
              return <AppLink link={appLink} />;

            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <Link
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                color="info"
                variant="plain"
              >
                {children}
              </Link>
            );
          }
          case "ul": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <ul
                style={{
                  margin: "0.5em 0",
                  paddingLeft: "1.5em",
                  listStyleType: "disc",
                  listStylePosition: "outside"
                }}
              >
                {children}
              </ul>
            );
          }
          case "ol": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <ol
                style={{
                  margin: "0.5em 0",
                  paddingLeft: "1.5em",
                  listStyleType: "decimal",
                  listStylePosition: "outside"
                }}
              >
                {children}
              </ol>
            );
          }
          case "li": {
            const children = domToReact(
              (domNode.children ?? []) as any,
              options
            );
            return (
              <li style={{ marginBottom: "0.35em" }}>
                <Typography
                  whiteSpace={whiteSpace}
                  fontSize={level ? undefined : "inherit"}
                  level={level}
                  textColor={textColor}
                >
                  {children}
                </Typography>
              </li>
            );
          }
          case "pre": {
            const codeNode = (domNode.children ?? []).find(
              (child: any) => child.type === "tag" && child.name === "code"
            ) as any;
            const className: string = codeNode?.attribs?.class ?? "";
            const language = className.startsWith("language-")
              ? className.slice("language-".length)
              : null;
            const code = collectNodeText(
              codeNode?.children ?? domNode.children ?? []
            ).replace(/\n$/, "");
            return <CodeBlock code={code} language={language} />;
          }
          case "br":
            return <br />;
          default:
            return undefined;
        }
      }
    };

    return parse(html, options);
  }, [
    value,
    enlargeEmojiOnly,
    html,
    textColor,
    props,
    level,
    isInline,
    whiteSpace,
    role
  ]);

  if (isInline)
    return (
      <MarkdownSpaceContext value={spaceId}>
        <MarkdownChannelContext value={channelId}>
          <Typography
            whiteSpace="inherit"
            fontSize={level ? undefined : "inherit"}
            level={level}
            textColor={textColor}
            {...props}
          >
            {content}
          </Typography>
        </MarkdownChannelContext>
      </MarkdownSpaceContext>
    );

  return (
    <MarkdownSpaceContext value={spaceId}>
      <MarkdownChannelContext value={channelId}>
        <Box
          display="block"
          height="100%"
          overflowX="hidden"
          overflowY="auto"
          fontSize="inherit"
        >
          {content}
        </Box>
      </MarkdownChannelContext>
    </MarkdownSpaceContext>
  );
};
