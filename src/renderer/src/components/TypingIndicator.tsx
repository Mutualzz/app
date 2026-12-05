import { interpolateNodes, nameToken } from "@utils/interpolateNodes";
import {
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { observer } from "mobx-react-lite";
import { useAppStore } from "@hooks/useStores";
import { Typography } from "@mutualzz/ui-web";
import { Paper } from "@components/Paper";
import { useTranslation } from "react-i18next";
import { UserTypingTrio } from "@components/UserTypingTrio";

export const TypingIndicator = observer(
  ({ channelId }: { channelId: string }) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");

    if (app.settings?.showTypingIndicators === false) {
      return null;
    }

    const users = app.typing.getUsersTyping(channelId);
    const typingSpaceId = app.channels.get(channelId)?.spaceId;
    const typingSpace = typingSpaceId
      ? app.spaces.get(typingSpaceId)
      : undefined;

    if (users.length === 0) return null;

    const styledNames = users.slice(0, 2).map((user) => {
      const member = typingSpace?.members.get(user.id);
      return (
        <span
          key={user.id}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            verticalAlign: "bottom"
          }}
        >
          <UserTypingTrio
            user={user}
            member={member}
            emojiSize={16}
            dotSize={5}
          />
          <UserDisplayName
            userId={user.id}
            nameStyle={resolveNameStyle(member, user)}
          >
            {user.displayName}
          </UserDisplayName>
        </span>
      );
    });

    const template =
      users.length === 1
        ? t("typing.one", { name: nameToken(0) })
        : users.length === 2
          ? t("typing.two", { name1: nameToken(0), name2: nameToken(1) })
          : t("typing.many", { name1: nameToken(0), name2: nameToken(1) });

    const text = interpolateNodes(template, styledNames);

    return (
      <Paper
        borderTopLeftRadius={6}
        borderTopRightRadius={6}
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={1.25}
        alignItems="center"
        spacing={0.75}
      >
        <Typography
          textColor="secondary"
          css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
        >
          {text}
        </Typography>
      </Paper>
    );
  }
);
