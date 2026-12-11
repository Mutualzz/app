import { MarkdownRenderer } from "@components/Markdown/MarkdownRenderer/MarkdownRenderer";
import {
  DetailsBase,
  MessageBase,
  MessageContent,
  MessageContentText,
  MessageInfo,
  MessageRow,
  ReplyAuthorName,
  ReplyConnectorArea,
  ReplyConnectorLine,
  ReplyContent,
  ReplyContentText,
  ReplySection
} from "@components/Message/MessageBase";
import { useAppStore } from "@hooks/useStores";
import { getMessageAuthorColor } from "@mutualzz/client";
import type { AvatarCosmeticOverrides } from "@components/Cosmetics/CosmeticDecoration";
import type { ColorLike } from "@mutualzz/ui-core";
import { Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { observer } from "mobx-react-lite";
import type { ReactNode } from "react";
import { MockMessageToolbar } from "./MockMessageToolbar";
import { PreviewAvatar, PreviewName } from "./MockParts";
import type { PreviewPerson } from "./usePreviewData";

interface MockReply {
  person: PreviewPerson;
  content: string;
}

interface Props {
  person: PreviewPerson;
  time: string;
  content: string;
  mentionsYou?: boolean;
  reply?: MockReply;
  grouped?: boolean;
  failed?: boolean;
  showToolbar?: boolean;
  cosmeticOverrides?: AvatarCosmeticOverrides;
  children?: ReactNode;
}

export const MockMessage = observer(
  ({
    person,
    time,
    content,
    mentionsYou,
    reply,
    grouped,
    failed,
    showToolbar,
    cosmeticOverrides,
    children
  }: Props) => {
    const app = useAppStore();
    const { theme } = useTheme();
    const nameColor = getMessageAuthorColor({
      showRoleColors: app.settings?.showRoleColorsInMessages ?? false,
      primaryTextColor: String(theme.typography.colors.primary),
      roleColor: person.roleColor,
      accentColor: person.accentColor
    }) as ColorLike;
    const isMine = person.user
      ? person.user.id === app.account?.id
      : person.key === "alice";

    return (
      <div css={{ position: "relative" }}>
        {showToolbar && (
          <MockMessageToolbar isMine={isMine} header={!grouped} />
        )}
        <MessageBase
          header={!grouped}
          highlight={mentionsYou ? theme.colors.warning : null}
          css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
        >
          {reply && !grouped && (
            <ReplySection>
              <ReplyConnectorArea>
                <ReplyConnectorLine />
              </ReplyConnectorArea>
              <ReplyContent>
                <PreviewAvatar person={reply.person} size={28} />
                <ReplyAuthorName>
                  <Typography textColor="muted" level="body-xs">
                    <PreviewName person={reply.person} />
                  </Typography>
                </ReplyAuthorName>
                <ReplyContentText>
                  <MarkdownRenderer
                    role="preview"
                    textColor="muted"
                    level="body-xs"
                    value={reply.content}
                  />
                </ReplyContentText>
              </ReplyContent>
            </ReplySection>
          )}

          <MessageRow header={!grouped}>
            <MessageInfo>
              {!grouped && (
                <PreviewAvatar
                  person={person}
                  size={48}
                  cosmeticOverrides={cosmeticOverrides}
                />
              )}
            </MessageInfo>
            <MessageContent>
              {!grouped && (
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={0.75}
                  flexShrink={0}
                  minWidth={0}
                >
                  <Typography textColor={nameColor}>
                    <PreviewName
                      person={person}
                      fallbackColor={String(nameColor)}
                    />
                  </Typography>
                  <Typography level="body-sm" textColor="muted">
                    ·
                  </Typography>
                  <DetailsBase>
                    <time>{time}</time>
                  </DetailsBase>
                </Stack>
              )}

              <MessageContentText>
                <Stack alignItems="center" spacing={1.25}>
                  <MarkdownRenderer
                    textColor={failed ? theme.colors.danger : "primary"}
                    value={content}
                    css={{ flex: 1, minWidth: 0 }}
                  />
                </Stack>
              </MessageContentText>

              {children}
            </MessageContent>
          </MessageRow>
        </MessageBase>
      </div>
    );
  }
);
