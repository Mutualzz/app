import {
  ForumEmojiPicker,
  type ForumEmojiValue
} from "@components/Forum/ForumEmojiPicker";
import { IconButton } from "@components/IconButton";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { Tooltip } from "@components/Tooltip";
import {
  SettingsSection,
  SettingsSelectField,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useDraft } from "@hooks/useDraft";
import { useForum } from "@hooks/useForum";
import { useAppStore } from "@hooks/useStores";
import {
  formatSlowmodeDuration,
  SLOWMODE_OPTIONS_SECONDS
} from "@mutualzz/client";
import {
  type APIForum,
  FORUM_MAX_TAGS,
  ForumLayout,
  ForumSortOrder
} from "@mutualzz/types";
import { FORUM_TAG_NAME_MAX_LENGTH } from "@mutualzz/validators";
import { Button, Input, Stack, Switch, Typography } from "@mutualzz/ui-web";
import { PlusIcon, TrashIcon, XIcon } from "@phosphor-icons/react";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { useMutation } from "@tanstack/react-query";
import { forumQueryKey, sortedForumTags } from "@utils/forums";
import { errorMessage } from "@utils/threads";
import { observer } from "mobx-react-lite";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  space: Space;
  channel: Channel;
}

interface DraftTag {
  key: string;
  id?: string;
  name: string;
  emojiId: string | null;
  emojiName: string | null;
  moderated: boolean;
}

interface ForumDraft {
  defaultReactionEmoji: ForumEmojiValue | null;
  defaultSortOrder: ForumSortOrder;
  defaultLayout: ForumLayout;
  defaultThreadRateLimitPerUser: number;
  requireTag: boolean;
  tags: DraftTag[];
}

let newTagCounter = 0;

const pickDraft = (
  forum: APIForum | undefined,
  channel: Channel
): ForumDraft => ({
  defaultReactionEmoji:
    forum?.defaultReactionEmojiId || forum?.defaultReactionEmojiName
      ? {
          emojiId: forum.defaultReactionEmojiId,
          emojiName: forum.defaultReactionEmojiName
        }
      : null,
  defaultSortOrder: forum?.defaultSortOrder ?? ForumSortOrder.LatestActivity,
  defaultLayout: forum?.defaultLayout ?? ForumLayout.List,
  defaultThreadRateLimitPerUser: forum?.defaultThreadRateLimitPerUser ?? 0,
  requireTag: channel.requiresTag,
  tags: sortedForumTags(forum?.tags).map((tag) => ({
    key: tag.id,
    id: tag.id,
    name: tag.name,
    emojiId: tag.emojiId,
    emojiName: tag.emojiName,
    moderated: tag.moderated
  }))
});

export const ChannelForumSettings = observer(({ space, channel }: Props) => {
  const app = useAppStore();
  const { t } = useTranslation("space");
  const { t: tChat } = useTranslation("chat");
  const { t: tCommon } = useTranslation("common");
  const { data: forum, isLoading } = useForum(channel.id);

  const { draft, dirty, reset, setDraft, commitBase } = useDraft<ForumDraft>(
    () => pickDraft(forum, channel),
    [channel.id, forum]
  );

  const tagNames = draft.tags.map((tag) => tag.name.trim().toLowerCase());
  const tagsValid =
    tagNames.every((name) => name.length > 0) &&
    new Set(tagNames).size === tagNames.length;

  const { mutate: save, isPending } = useMutation({
    mutationKey: ["update-forum", channel.id],
    mutationFn: () =>
      app.rest.patch<APIForum>(`/channels/${channel.id}/forum`, {
        defaultReactionEmoji: draft.defaultReactionEmoji
          ? {
              id: draft.defaultReactionEmoji.emojiId,
              name: draft.defaultReactionEmoji.emojiName
            }
          : null,
        defaultSortOrder: draft.defaultSortOrder,
        defaultLayout: draft.defaultLayout,
        defaultThreadRateLimitPerUser: draft.defaultThreadRateLimitPerUser,
        requireTag: draft.requireTag,
        tags: draft.tags.map((tag) => ({
          id: tag.id,
          name: tag.name.trim(),
          emojiId: tag.emojiId,
          emojiName: tag.emojiName,
          moderated: tag.moderated
        }))
      }),
    onSuccess: (updated) => {
      app.queryClient.setQueryData(forumQueryKey(channel.id), updated);
      commitBase({
        ...pickDraft(updated, channel),
        requireTag: draft.requireTag
      });
    },
    onError: (error) =>
      toast.error(errorMessage(error, t("profile.genericError")))
  });

  useSettingsDraft({
    dirty,
    saving: isPending,
    canSave: tagsValid && !isLoading,
    onSave: save,
    onReset: reset
  });

  const updateTag = (key: string, changes: Partial<DraftTag>) =>
    setDraft((previous) => ({
      ...previous,
      tags: previous.tags.map((tag) =>
        tag.key === key ? { ...tag, ...changes } : tag
      )
    }));

  const slowmodeOptions = SLOWMODE_OPTIONS_SECONDS.map((seconds) => ({
    value: seconds.toString(),
    label:
      seconds === 0
        ? t("channels.slowmodeOff")
        : formatSlowmodeDuration(seconds, tCommon)
  }));

  return (
    <Stack direction="column" spacing={4}>
      <SettingsSection>
        <Stack direction="column" spacing={1.25}>
          <Stack direction="column" spacing={0.5}>
            <Typography level="body-md" fontWeight="bold">
              {t("forum.tags")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {t("forum.tagsHint", { count: FORUM_MAX_TAGS })}
            </Typography>
          </Stack>
          {draft.tags.map((tag) => (
            <Stack
              key={tag.key}
              direction="row"
              alignItems="center"
              spacing={1.5}
            >
              <ForumEmojiPicker
                spaceId={space.id}
                label={t("forum.tagEmoji")}
                value={tag}
                onChange={(value) => updateTag(tag.key, value)}
              />
              <Input
                fullWidth
                size="sm"
                value={tag.name}
                maxLength={FORUM_TAG_NAME_MAX_LENGTH}
                aria-label={t("forum.tagName")}
                placeholder={t("forum.tagName")}
                onChange={(event) =>
                  updateTag(tag.key, { name: event.target.value })
                }
              />
              <Tooltip content={t("forum.moderatedHint")}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography
                    level="body-xs"
                    textColor="muted"
                    whiteSpace="nowrap"
                  >
                    {t("forum.moderated")}
                  </Typography>
                  <Switch
                    checked={tag.moderated}
                    aria-label={t("forum.moderated")}
                    onChange={(event) =>
                      updateTag(tag.key, { moderated: event.target.checked })
                    }
                  />
                </Stack>
              </Tooltip>
              <Tooltip content={t("forum.removeTag")}>
                <IconButton
                  size="sm"
                  color="danger"
                  aria-label={t("forum.removeTag")}
                  onClick={() =>
                    setDraft((previous) => ({
                      ...previous,
                      tags: previous.tags.filter(
                        (existing) => existing.key !== tag.key
                      )
                    }))
                  }
                >
                  <TrashIcon weight="fill" />
                </IconButton>
              </Tooltip>
            </Stack>
          ))}
          {draft.tags.length < FORUM_MAX_TAGS && (
            <Button
              size="sm"
              variant="soft"
              color="neutral"
              startDecorator={<PlusIcon weight="bold" />}
              css={{ alignSelf: "flex-start" }}
              onClick={() =>
                setDraft((previous) => ({
                  ...previous,
                  tags: [
                    ...previous.tags,
                    {
                      key: `new-${(newTagCounter += 1)}`,
                      name: "",
                      emojiId: null,
                      emojiName: null,
                      moderated: false
                    }
                  ]
                }))
              }
            >
              {t("forum.addTag")}
            </Button>
          )}
        </Stack>
        <SettingsToggleRow
          title={t("forum.requireTag")}
          description={t("forum.requireTagHint")}
          checked={draft.requireTag}
          onChange={(checked) =>
            setDraft((previous) => ({ ...previous, requireTag: checked }))
          }
        />
      </SettingsSection>
      <SettingsSection>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Stack direction="column" spacing={0.5} flex={1} minWidth={0}>
            <Typography level="body-md" fontWeight="bold">
              {t("forum.defaultReaction")}
            </Typography>
            <Typography level="body-sm" textColor="muted">
              {t("forum.defaultReactionHint")}
            </Typography>
          </Stack>
          <ForumEmojiPicker
            spaceId={space.id}
            label={t("forum.defaultReaction")}
            value={draft.defaultReactionEmoji}
            onChange={(value) =>
              setDraft((previous) => ({
                ...previous,
                defaultReactionEmoji: value
              }))
            }
          />
          {draft.defaultReactionEmoji && (
            <Tooltip content={t("forum.clearDefaultReaction")}>
              <IconButton
                size="sm"
                aria-label={t("forum.clearDefaultReaction")}
                onClick={() =>
                  setDraft((previous) => ({
                    ...previous,
                    defaultReactionEmoji: null
                  }))
                }
              >
                <XIcon weight="bold" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
        <SettingsSelectField
          title={t("forum.defaultSort")}
          value={String(draft.defaultSortOrder)}
          onChange={(value) =>
            setDraft((previous) => ({
              ...previous,
              defaultSortOrder: Number(value) as ForumSortOrder
            }))
          }
          options={[
            {
              value: String(ForumSortOrder.LatestActivity),
              label: tChat("forum.sortLatestActivity")
            },
            {
              value: String(ForumSortOrder.CreationDate),
              label: tChat("forum.sortCreationDate")
            }
          ]}
        />
        <SettingsSelectField
          title={t("forum.defaultLayout")}
          description={t("forum.defaultLayoutHint")}
          value={String(draft.defaultLayout)}
          onChange={(value) =>
            setDraft((previous) => ({
              ...previous,
              defaultLayout: Number(value) as ForumLayout
            }))
          }
          options={[
            {
              value: String(ForumLayout.List),
              label: tChat("forum.layoutList")
            },
            {
              value: String(ForumLayout.Gallery),
              label: tChat("forum.layoutGallery")
            }
          ]}
        />
        <SettingsSelectField
          title={t("forum.defaultPostSlowmode")}
          description={t("forum.defaultPostSlowmodeHint")}
          value={String(draft.defaultThreadRateLimitPerUser)}
          onChange={(value) =>
            setDraft((previous) => ({
              ...previous,
              defaultThreadRateLimitPerUser: Number(value)
            }))
          }
          options={slowmodeOptions}
        />
      </SettingsSection>
    </Stack>
  );
});
