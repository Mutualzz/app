import { interpolateNodes, nameToken } from "@utils/interpolateNodes";
import {
  resolveNameStyle,
  UserDisplayName
} from "@components/User/UserDisplayName";
import { observer } from "mobx-react-lite";
import { useAppStore } from "@hooks/useStores";
import { Typography, useTheme } from "@mutualzz/ui-web";
import { Paper } from "@components/Paper";
import { useTranslation } from "react-i18next";
import { UserTypingTrio } from "@components/UserTypingTrio";
import { resolveTypingText } from "@utils/typingEmojis";

export const TypingIndicator = observer(
  ({ channelId }: { channelId: string }) => {
    const app = useAppStore();
    const { t } = useTranslation("chat");
    const { theme } = useTheme();

    if (app.settings?.showTypingIndicators === false) {
      return null;
    }

    const users = app.typing.getUsersTyping(channelId);
    const typingSpaceId = app.channels.get(channelId)?.spaceId;
    const typingSpace = typingSpaceId
      ? app.spaces.get(typingSpaceId)
      : undefined;

    if (users.length === 0) return null;

    const showCustom = app.settings?.showCustomTypingEmojis !== false;
    const namedUsers = users.slice(0, 2);
    const customTexts = namedUsers.map((user) =>
      resolveTypingText(user, typingSpace?.members.get(user.id), showCustom)
    );
    const textToken = (index: number) => nameToken(namedUsers.length + index);
    const segment = (index: number) =>
      customTexts[index]
        ? t("typing.segmentCustom", {
            name: nameToken(index),
            text: textToken(index)
          })
        : t("typing.segment", { name: nameToken(index) });

    const styledNames = namedUsers.map((user) => {
      const member = typingSpace?.members.get(user.id);
      return (
        <span
          key={user.id}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: theme.spacing(1.5),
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
        ? customTexts[0]
          ? t("typing.oneCustom", { name: nameToken(0), text: textToken(0) })
          : t("typing.one", { name: nameToken(0) })
        : users.length === 2
          ? customTexts.some(Boolean)
            ? t("typing.twoCustom", { first: segment(0), second: segment(1) })
            : t("typing.two", { name1: nameToken(0), name2: nameToken(1) })
          : t("typing.many", { name1: nameToken(0), name2: nameToken(1) });

    const text = interpolateNodes(template, [...styledNames, ...customTexts]);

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
