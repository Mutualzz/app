import { useAppStore } from "@hooks/useStores";
import { type Snowflake } from "@mutualzz/types";
import { Typography } from "@mutualzz/ui-web";
import { ArticleIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { observer } from "mobx-react-lite";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { LinkPill, type LinkPillSlateProps } from "./LinkPill";

interface Props extends LinkPillSlateProps {
  postId: Snowflake;
}

export const PostLink = observer(({ postId, attributes, children }: Props) => {
  const { t } = useTranslation("chat");
  const app = useAppStore();
  const navigate = useNavigate();
  const author = app.linkResolver.getPostAuthor(postId);
  const isLoaded = !!author;

  useEffect(() => {
    if (app.isGatewayReady && !isLoaded) app.linkResolver.requestPost(postId);
  }, [app, app.isGatewayReady, isLoaded, postId]);

  return (
    <LinkPill
      attributes={attributes}
      onOpen={() => navigate({ to: "/feed/posts/$postId", params: { postId } })}
      content={
        <>
          <ArticleIcon weight="fill" size={14} />
          <Typography lineHeight={1}>
            {author
              ? t("mentions.postBy", { name: author.displayName })
              : t("mentions.post")}
          </Typography>
        </>
      }
    >
      {children}
    </LinkPill>
  );
});
