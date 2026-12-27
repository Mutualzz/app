import { Button } from "@components/Button";
import { ChannelName } from "@components/Channel/ChannelName";
import { ForumEmojiPicker } from "@components/Forum/ForumEmojiPicker";
import { Paper } from "@components/Paper";
import {
  everyoneCanSend,
  everyoneCanView,
  isOnboardingChannel
} from "@components/SpaceOnboarding/spaceOnboarding.utils";
import { UserAvatar } from "@components/User/UserAvatar";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  SPACE_GUIDE_RESOURCE_DESCRIPTION_MAX_LENGTH,
  SPACE_GUIDE_RESOURCE_TITLE_MAX_LENGTH,
  SPACE_GUIDE_TODO_TITLE_MAX_LENGTH,
  SPACE_GUIDE_WELCOME_MAX_LENGTH,
  SPACE_GUIDE_WELCOME_MENTION,
  SpaceGuideTodoAction
} from "@mutualzz/types";
import {
  Input,
  Option,
  Select,
  Stack,
  Textarea,
  Typography
} from "@mutualzz/ui-web";
import type { Channel } from "@stores/objects/Channel";
import type { Space } from "@stores/objects/Space";
import { observer } from "mobx-react-lite";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  EMPTY_IMAGE_DRAFT,
  SpaceImageField
} from "../../../general/profile/SpaceImageField";
import { ModalField } from "../OnboardingAnswerModal";
import {
  type GuideResourceDraft,
  type GuideTodoDraft,
  isResourceComplete,
  isTodoComplete
} from "./guideDraft";

const NO_CHANNEL = "__none__";

const ModalFrame = observer(
  ({
    title,
    complete,
    isNew,
    onSave,
    onDelete,
    children
  }: {
    title: string;
    complete: boolean;
    isNew: boolean;
    onSave: () => void;
    onDelete: () => void;
    children: ReactNode;
  }) => {
    const app = useAppStore();
    const { t } = useTranslation(["space", "common"]);
    const { closeModal } = useModal();

    return (
      <Paper
        surfaceRole="modal"
        elevation={app.settings?.preferEmbossed ? 5 : 1}
        p={5}
        borderRadius={12}
        direction="column"
        spacing={4}
        width={480}
        maxWidth="90vw"
        maxHeight="85vh"
        overflow="auto"
      >
        <Typography level="h5" fontWeight="bold">
          {title}
        </Typography>
        {children}
        <Stack direction="row" alignItems="center" spacing={1.25}>
          {!isNew && (
            <Button
              color="danger"
              variant="plain"
              onClick={() => {
                onDelete();
                closeModal();
              }}
            >
              {t("common:delete")}
            </Button>
          )}
          <Stack flex={1} />
          <Button color="neutral" onClick={() => closeModal()}>
            {t("common:cancel")}
          </Button>
          <Button
            color="primary"
            disabled={!complete}
            onClick={() => {
              onSave();
              closeModal();
            }}
          >
            {t("common:save")}
          </Button>
        </Stack>
      </Paper>
    );
  }
);

const ChannelSelect = ({
  channels,
  value,
  label,
  onChange
}: {
  channels: Channel[];
  value: string | null;
  label: string;
  onChange: (channelId: string | null) => void;
}) => {
  const { t } = useTranslation("space");
  return (
    <Select
      color="neutral"
      aria-label={label}
      value={value ?? NO_CHANNEL}
      onValueChange={(selected) =>
        onChange(selected === NO_CHANNEL ? null : String(selected))
      }
    >
      <Option value={NO_CHANNEL}>{t("guide.settings.pickChannel")}</Option>
      {channels.map((channel) => (
        <Option key={channel.id} value={channel.id}>
          <ChannelName
            prefix="#"
            name={channel.name}
            spaceId={channel.spaceId}
          />
        </Option>
      ))}
    </Select>
  );
};

export const guideTodoChannels = (space: Space, action: SpaceGuideTodoAction) =>
  space.channels.filter(
    (channel) =>
      isOnboardingChannel(channel) &&
      (action === SpaceGuideTodoAction.Chat
        ? everyoneCanSend(space, channel)
        : everyoneCanView(space, channel))
  );

export const guideResourceChannels = (space: Space) =>
  space.channels.filter(
    (channel) =>
      isOnboardingChannel(channel) &&
      everyoneCanView(space, channel) &&
      !everyoneCanSend(space, channel)
  );

export const GuideTodoModal = observer(
  ({
    space,
    initial,
    isNew,
    onSave,
    onDelete
  }: {
    space: Space;
    initial: GuideTodoDraft;
    isNew: boolean;
    onSave: (todo: GuideTodoDraft) => void;
    onDelete: () => void;
  }) => {
    const { t } = useTranslation("space");
    const [todo, setTodo] = useState(initial);
    const update = (changes: Partial<GuideTodoDraft>) =>
      setTodo((current) => ({ ...current, ...changes }));
    const channels = guideTodoChannels(space, todo.action);
    const channelValid =
      !!todo.channelId &&
      channels.some((channel) => channel.id === todo.channelId);

    return (
      <ModalFrame
        title={
          isNew ? t("guide.settings.addTodo") : t("guide.settings.editTodo")
        }
        complete={isTodoComplete(todo) && channelValid}
        isNew={isNew}
        onSave={() => onSave(todo)}
        onDelete={onDelete}
      >
        <ModalField label={t("guide.settings.todoAction")}>
          <Select
            color="neutral"
            aria-label={t("guide.settings.todoAction")}
            value={String(todo.action)}
            onValueChange={(value) =>
              update({ action: Number(value) as SpaceGuideTodoAction })
            }
          >
            <Option value={String(SpaceGuideTodoAction.View)}>
              {t("guide.settings.actionView")}
            </Option>
            <Option value={String(SpaceGuideTodoAction.Chat)}>
              {t("guide.settings.actionChat")}
            </Option>
          </Select>
        </ModalField>
        <ModalField
          label={t("guide.settings.channel")}
          description={
            todo.action === SpaceGuideTodoAction.Chat
              ? t("guide.settings.chatChannelHint")
              : t("guide.settings.viewChannelHint")
          }
        >
          <ChannelSelect
            channels={channels}
            value={channelValid ? todo.channelId : null}
            label={t("guide.settings.channel")}
            onChange={(channelId) => update({ channelId })}
          />
        </ModalField>
        <ModalField label={t("guide.settings.todoTitle")}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <ForumEmojiPicker
              spaceId={space.id}
              label={t("guide.settings.emoji")}
              value={{ emojiId: todo.emojiId, emojiName: todo.emojiUnicode }}
              onChange={(emoji) =>
                update({
                  emojiId: emoji.emojiId,
                  emojiUnicode: emoji.emojiId ? null : emoji.emojiName
                })
              }
            />
            <Input
              type="text"
              fullWidth
              value={todo.title}
              maxLength={SPACE_GUIDE_TODO_TITLE_MAX_LENGTH}
              placeholder={t("guide.settings.todoTitlePlaceholder")}
              aria-label={t("guide.settings.todoTitle")}
              onChange={(event) => update({ title: event.target.value })}
            />
          </Stack>
        </ModalField>
      </ModalFrame>
    );
  }
);

export const GuideResourceModal = observer(
  ({
    space,
    initial,
    isNew,
    onSave,
    onDelete
  }: {
    space: Space;
    initial: GuideResourceDraft;
    isNew: boolean;
    onSave: (resource: GuideResourceDraft) => void;
    onDelete: () => void;
  }) => {
    const { t } = useTranslation("space");
    const [resource, setResource] = useState(initial);
    const update = (changes: Partial<GuideResourceDraft>) =>
      setResource((current) => ({ ...current, ...changes }));
    const channels = guideResourceChannels(space);
    const channelValid =
      !!resource.channelId &&
      channels.some((channel) => channel.id === resource.channelId);

    return (
      <ModalFrame
        title={
          isNew
            ? t("guide.settings.addResource")
            : t("guide.settings.editResource")
        }
        complete={isResourceComplete(resource) && channelValid}
        isNew={isNew}
        onSave={() => onSave(resource)}
        onDelete={onDelete}
      >
        <ModalField
          label={t("guide.settings.channel")}
          description={t("guide.settings.resourceChannelHint")}
        >
          <ChannelSelect
            channels={channels}
            value={channelValid ? resource.channelId : null}
            label={t("guide.settings.channel")}
            onChange={(channelId) => update({ channelId })}
          />
        </ModalField>
        <ModalField label={t("guide.settings.resourceTitle")}>
          <Input
            type="text"
            fullWidth
            value={resource.title}
            maxLength={SPACE_GUIDE_RESOURCE_TITLE_MAX_LENGTH}
            placeholder={t("guide.settings.resourceTitlePlaceholder")}
            aria-label={t("guide.settings.resourceTitle")}
            onChange={(event) => update({ title: event.target.value })}
          />
        </ModalField>
        <ModalField label={t("guide.settings.resourceDescription")}>
          <Textarea
            value={resource.description}
            maxLength={SPACE_GUIDE_RESOURCE_DESCRIPTION_MAX_LENGTH}
            rows={3}
            aria-label={t("guide.settings.resourceDescription")}
            onChange={(event) => update({ description: event.target.value })}
          />
        </ModalField>
        <ModalField
          label={t("guide.settings.resourceImage")}
          description={t("guide.settings.resourceImageHint")}
        >
          <SpaceImageField
            currentUrl={
              resource.image ? space.guideResourceUrl(resource.image) : null
            }
            draft={
              resource.file
                ? { file: resource.file, remove: false }
                : EMPTY_IMAGE_DRAFT
            }
            onChange={(draft) =>
              update(
                draft.remove
                  ? { file: null, image: null }
                  : draft.file
                    ? { file: draft.file }
                    : { file: null }
              )
            }
            width="100%"
            height={200}
          />
        </ModalField>
      </ModalFrame>
    );
  }
);

const NO_AUTHOR = "__none__";

export const guideWelcomeAuthors = (space: Space) => [
  ...new Map(
    [
      space.members.get(space.ownerId),
      ...space.members.all.filter((member) =>
        member.hasPermission("ManageSpace")
      )
    ]
      .filter((member) => !!member)
      .map((member) => [member.userId, member])
  ).values()
];

export const GuideWelcomeModal = observer(
  ({
    space,
    initialAuthorId,
    initialMessage,
    onSave
  }: {
    space: Space;
    initialAuthorId: string | null;
    initialMessage: string;
    onSave: (authorId: string | null, message: string) => void;
  }) => {
    const { t } = useTranslation("space");
    const [authorId, setAuthorId] = useState(initialAuthorId);
    const [message, setMessage] = useState(initialMessage);
    const authors = guideWelcomeAuthors(space);

    return (
      <ModalFrame
        title={t("guide.settings.editWelcome")}
        complete={!!authorId && message.trim().length > 0}
        isNew
        onSave={() => onSave(authorId, message)}
        onDelete={() => undefined}
      >
        <ModalField label={t("guide.settings.welcomeAuthor")}>
          <Select
            color="neutral"
            aria-label={t("guide.settings.welcomeAuthor")}
            value={authorId ?? NO_AUTHOR}
            onValueChange={(value) =>
              setAuthorId(value === NO_AUTHOR ? null : String(value))
            }
          >
            <Option value={NO_AUTHOR}>{t("guide.settings.pickAuthor")}</Option>
            {authors.map((member) => (
              <Option key={member.userId} value={member.userId}>
                <Stack direction="row" alignItems="center" spacing={1.5}>
                  <UserAvatar user={member.user} member={member} size={20} />
                  {member.displayName}
                </Stack>
              </Option>
            ))}
          </Select>
        </ModalField>
        <ModalField
          label={t("guide.settings.welcomeMessage")}
          description={t("guide.settings.welcomeDescription", {
            mention: SPACE_GUIDE_WELCOME_MENTION
          })}
        >
          <Textarea
            value={message}
            maxLength={SPACE_GUIDE_WELCOME_MAX_LENGTH}
            rows={5}
            autoFocus
            placeholder={t("guide.settings.welcomePlaceholder", {
              mention: SPACE_GUIDE_WELCOME_MENTION
            })}
            aria-label={t("guide.settings.welcomeMessage")}
            onChange={(event) => setMessage(event.target.value)}
          />
          <Typography level="body-xs" textColor="muted" textAlign="right">
            {message.length}/{SPACE_GUIDE_WELCOME_MAX_LENGTH}
          </Typography>
        </ModalField>
      </ModalFrame>
    );
  }
);
