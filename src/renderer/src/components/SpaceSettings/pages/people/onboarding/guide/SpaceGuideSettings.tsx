import { Button } from "@components/Button";
import { ChannelEntityIcon } from "@components/Channel/ChannelEntityIcon";
import { ChannelName } from "@components/Channel/ChannelName";
import { ForumTagEmoji } from "@components/Forum/ForumTags";
import { IconButton } from "@components/IconButton";
import { Tooltip } from "@components/Tooltip";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { GuideWelcomeCard } from "@components/SpaceGuide/GuideWelcomeCard";
import { spaceGuideQueryKey } from "@components/SpaceGuide/spaceGuide.utils";
import { useSpaceGuide } from "@components/SpaceGuide/useSpaceGuide";
import {
  SettingsSection,
  SettingsToggleRow
} from "@components/UserSettings/SettingsField";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import {
  type APISpace,
  type APISpaceGuide,
  type HttpException,
  SPACE_GUIDE_MAX_RESOURCES,
  SPACE_GUIDE_MAX_TODOS
} from "@mutualzz/types";
import { formatColor } from "@mutualzz/ui-core";
import {
  CircularProgress,
  Divider,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  ArrowLeftIcon,
  CheckIcon,
  HashIcon,
  PencilSimpleIcon,
  XIcon
} from "@phosphor-icons/react";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isSafetyFilterError } from "@utils/safetyFilter";
import { observer } from "mobx-react-lite";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  EMPTY_IMAGE_DRAFT,
  isImageDraftDirty,
  SpaceImageField,
  type SpaceImageDraft,
  useImageDraftPreview
} from "../../../general/profile/SpaceImageField";
import { DashedAddButton } from "../DashedAddButton";
import {
  GuideResourceModal,
  guideResourceChannels,
  GuideTodoModal,
  GuideWelcomeModal
} from "./GuideItemModals";
import {
  emptyResource,
  emptyTodo,
  type GuideDraft,
  type GuideResourceDraft,
  type GuideTodoDraft,
  sameGuideDraft,
  toGuideBody,
  toGuideDraft
} from "./guideDraft";
import { GUIDE_PREVIEW_WIDTH, GuidePreview } from "./GuidePreview";

const ITEM_ICON_SIZE = 40;
const BANNER_PREVIEW_HEIGHT = 120;

interface Props {
  space: Space;
  onboardingEnabled: boolean;
  onBack: () => void;
}

const SectionHeader = ({
  title,
  description
}: {
  title: string;
  description: ReactNode;
}) => (
  <Stack direction="column" spacing={1}>
    <Typography level="h6" fontWeight="bold">
      {title}
    </Typography>
    <Typography level="body-sm" textColor="muted">
      {description}
    </Typography>
  </Stack>
);

const EditButton = ({
  label,
  onClick
}: {
  label: string;
  onClick: () => void;
}) => (
  <Tooltip content={label}>
    <IconButton
      size="sm"
      variant="solid"
      color="primary"
      aria-label={label}
      onClick={onClick}
    >
      <PencilSimpleIcon weight="fill" />
    </IconButton>
  </Tooltip>
);

const ItemIcon = ({ children }: { children: ReactNode }) => {
  const { theme } = useTheme();
  return (
    <Stack
      width={ITEM_ICON_SIZE}
      height={ITEM_ICON_SIZE}
      flexShrink={0}
      alignItems="center"
      justifyContent="center"
      borderRadius={999}
      css={{
        background: formatColor(theme.colors.neutral, {
          alpha: 12,
          format: "hexa"
        })
      }}
    >
      {children}
    </Stack>
  );
};

const ItemCard = ({
  leading,
  title,
  subtitle,
  trailing,
  outlined = false
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  outlined?: boolean;
}) => {
  const { theme } = useTheme();
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={3}
      px={3}
      py={2.5}
      borderRadius={10}
      css={{
        background: outlined
          ? "transparent"
          : formatColor(theme.colors.neutral, { alpha: 6, format: "hexa" }),
        border: `1px solid ${
          outlined
            ? formatColor(theme.colors.neutral, { alpha: 20, format: "hexa" })
            : "transparent"
        }`
      }}
    >
      {leading}
      <Stack direction="column" spacing={0.25} flex={1} minWidth={0}>
        <Typography level="body-md" fontWeight={600}>
          {title}
        </Typography>
        {subtitle && (
          <Typography level="body-xs" textColor="muted">
            {subtitle}
          </Typography>
        )}
      </Stack>
      {trailing}
    </Stack>
  );
};

export const SpaceGuideSettings = observer(
  ({ space, onboardingEnabled, onBack }: Props) => {
    const { t } = useTranslation(["space", "common"]);
    const app = useAppStore();
    const queryClient = useQueryClient();
    const { openModal } = useModal();
    const { data, isLoading } = useSpaceGuide(space.id);
    const [draft, setDraft] = useState<GuideDraft | null>(null);
    const [bannerDraft, setBannerDraft] =
      useState<SpaceImageDraft>(EMPTY_IMAGE_DRAFT);
    const [dismissedRecommendations, setDismissedRecommendations] =
      useState(false);
    const bannerPreviewUrl = useImageDraftPreview(
      space.guideBannerUrl,
      bannerDraft
    );

    useEffect(() => {
      if (data && !draft) setDraft(toGuideDraft(data));
    }, [data, draft]);

    const baseline = data ? toGuideDraft(data) : null;
    const guideDirty =
      !!draft && !!baseline && !sameGuideDraft(draft, baseline);
    const bannerDirty = isImageDraftDirty(bannerDraft);

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: async (current: GuideDraft) => {
        let savedGuide: APISpaceGuide | null = null;
        if (guideDirty) {
          const body = toGuideBody(current);
          const files = current.resources
            .map((resource, index) => ({ file: resource.file, index }))
            .filter(
              (entry): entry is { file: File; index: number } => !!entry.file
            );
          if (files.length > 0) {
            const formData = new FormData();
            formData.append("payload", JSON.stringify(body));
            for (const { file, index } of files)
              formData.append(`resourceImage${index}`, file);
            savedGuide = await app.rest.putFormData<APISpaceGuide>(
              `/spaces/${space.id}/guide`,
              formData
            );
          } else
            savedGuide = await app.rest.put<APISpaceGuide, typeof body>(
              `/spaces/${space.id}/guide`,
              body
            );
        }
        let savedSpace: APISpace | null = null;
        if (bannerDirty) {
          const formData = new FormData();
          if (bannerDraft.remove) formData.append("guideBanner", "");
          else if (bannerDraft.file)
            formData.append("guideBanner", bannerDraft.file);
          savedSpace = await app.rest.patchFormData<APISpace>(
            `/spaces/${space.id}`,
            formData
          );
        }
        return { savedGuide, savedSpace };
      },
      onSuccess: ({ savedGuide, savedSpace }) => {
        if (savedGuide) {
          queryClient.setQueryData(spaceGuideQueryKey(space.id), savedGuide);
          setDraft(toGuideDraft(savedGuide));
        }
        if (savedSpace) {
          space.update(savedSpace);
          setBannerDraft(EMPTY_IMAGE_DRAFT);
        }
        toast.success(t("profile.updatedSuccess"));
      },
      onError: (error: HttpException) => {
        if (isSafetyFilterError(error)) return;
        toast.error(
          error.errors?.[0]?.message ??
            error.message ??
            t("profile.genericError")
        );
      }
    });

    const welcomeReady =
      !!draft?.welcomeAuthorId && !!draft.welcomeMessage.trim();

    useSettingsDraft({
      dirty: guideDirty || bannerDirty,
      saving,
      onSave: () => {
        if (!draft) return;
        if (draft.enabled && !welcomeReady) {
          toast.error(t("guide.settings.welcomeRequired"));
          return;
        }
        save(draft);
      },
      onReset: () => {
        if (baseline) setDraft(baseline);
        setBannerDraft(EMPTY_IMAGE_DRAFT);
      }
    });

    if (isLoading || !draft)
      return (
        <Stack alignItems="center" justifyContent="center" p={6}>
          <CircularProgress />
        </Stack>
      );

    const updateDraft = (changes: Partial<GuideDraft>) =>
      setDraft((current) => (current ? { ...current, ...changes } : current));

    const channelOf = (channelId: string | null) =>
      space.channels.find((channel) => channel.id === channelId);

    const inChannel = (channelId: string | null) => {
      const channel = channelOf(channelId);
      if (!channel) return t("guide.settings.channelMissing");
      return (
        <>
          {t("guide.settings.inChannel")}{" "}
          <ChannelName prefix="#" name={channel.name} spaceId={space.id} />
        </>
      );
    };

    const channelIcon = (channelId: string | null) => {
      const channel = channelOf(channelId);
      return channel ? (
        <ChannelEntityIcon channel={channel} size={18} />
      ) : (
        <HashIcon size={18} />
      );
    };

    const openWelcome = () =>
      openModal(
        "space-guide-welcome",
        <GuideWelcomeModal
          space={space}
          initialAuthorId={draft.welcomeAuthorId}
          initialMessage={draft.welcomeMessage}
          onSave={(welcomeAuthorId, welcomeMessage) =>
            updateDraft({ welcomeAuthorId, welcomeMessage })
          }
        />
      );

    const openTodo = (todo: GuideTodoDraft, isNew: boolean) =>
      openModal(
        "space-guide-todo",
        <GuideTodoModal
          space={space}
          initial={todo}
          isNew={isNew}
          onSave={(saved) =>
            updateDraft({
              todos: isNew
                ? [...draft.todos, saved]
                : draft.todos.map((item) =>
                    item.key === saved.key ? saved : item
                  )
            })
          }
          onDelete={() =>
            updateDraft({
              todos: draft.todos.filter((item) => item.key !== todo.key)
            })
          }
        />
      );

    const openResource = (resource: GuideResourceDraft, isNew: boolean) =>
      openModal(
        "space-guide-resource",
        <GuideResourceModal
          space={space}
          initial={resource}
          isNew={isNew}
          onSave={(saved) =>
            updateDraft({
              resources: isNew
                ? [...draft.resources, saved]
                : draft.resources.map((item) =>
                    item.key === saved.key ? saved : item
                  )
            })
          }
          onDelete={() =>
            updateDraft({
              resources: draft.resources.filter(
                (item) => item.key !== resource.key
              )
            })
          }
        />
      );

    const usedResourceChannels = new Set(
      draft.resources.map((resource) => resource.channelId)
    );
    const recommendedChannels = dismissedRecommendations
      ? []
      : guideResourceChannels(space).filter(
          (channel) => !usedResourceChannels.has(channel.id)
        );
    const canAddResource = draft.resources.length < SPACE_GUIDE_MAX_RESOURCES;
    const canEnable = onboardingEnabled && welcomeReady;

    return (
      <Stack direction="column" spacing={4}>
        <Stack direction="row">
          <Button
            size="sm"
            variant="outlined"
            color="neutral"
            startDecorator={<ArrowLeftIcon weight="bold" />}
            onClick={onBack}
          >
            {t("common:back")}
          </Button>
        </Stack>
        <Stack direction="row" alignItems="flex-start" spacing={6}>
          <Stack direction="column" spacing={5} flex={1} minWidth={0}>
            <SettingsSection>
              <SettingsToggleRow
                title={t("guide.settings.enable")}
                description={
                  !onboardingEnabled
                    ? t("guide.settings.needsOnboarding")
                    : !welcomeReady
                      ? t("guide.settings.welcomeRequired")
                      : t("guide.settings.enableDescription")
                }
                checked={draft.enabled}
                disabled={saving || (!draft.enabled && !canEnable)}
                onChange={(enabled) => updateDraft({ enabled })}
              />
            </SettingsSection>

            <Stack direction="column" spacing={3}>
              <SectionHeader
                title={t("guide.settings.welcomeTitle")}
                description={t("guide.settings.welcomeSignDescription")}
              />
              {draft.welcomeMessage.trim() ? (
                <GuideWelcomeCard
                  space={space}
                  authorId={draft.welcomeAuthorId}
                  message={draft.welcomeMessage}
                  trailing={
                    <EditButton
                      label={t("guide.settings.editWelcome")}
                      onClick={openWelcome}
                    />
                  }
                />
              ) : (
                <DashedAddButton
                  label={t("guide.settings.addWelcome")}
                  onClick={openWelcome}
                />
              )}
            </Stack>

            <Divider lineColor="muted" css={{ opacity: 0.25 }} />

            <Stack direction="column" spacing={3}>
              <SectionHeader
                title={t("guide.settings.todosTitle")}
                description={t("guide.settings.todosDescription", {
                  number: SPACE_GUIDE_MAX_TODOS
                })}
              />
              <Stack direction="column" spacing={1}>
                <Typography level="body-sm" fontWeight={600}>
                  {t("guide.settings.badExample")}
                </Typography>
                <ItemCard
                  outlined
                  leading={
                    <ItemIcon>
                      <Typography display="flex" variant="plain" color="danger">
                        <XIcon size={18} weight="bold" />
                      </Typography>
                    </ItemIcon>
                  }
                  title={t("guide.settings.badExampleTitle")}
                  subtitle={t("guide.settings.badExampleChannel")}
                />
              </Stack>
              <Stack direction="column" spacing={1.5}>
                {draft.todos.map((todo) => (
                  <ItemCard
                    key={todo.key}
                    leading={
                      <ItemIcon>
                        {todo.emojiId || todo.emojiUnicode ? (
                          <ForumTagEmoji
                            emojiId={todo.emojiId}
                            emojiName={todo.emojiUnicode}
                            size={20}
                          />
                        ) : (
                          channelIcon(todo.channelId)
                        )}
                      </ItemIcon>
                    }
                    title={todo.title}
                    subtitle={inChannel(todo.channelId)}
                    trailing={
                      <EditButton
                        label={t("guide.settings.editTodo")}
                        onClick={() => openTodo(todo, false)}
                      />
                    }
                  />
                ))}
                {draft.todos.length < SPACE_GUIDE_MAX_TODOS && (
                  <DashedAddButton
                    label={t("guide.settings.addTodo")}
                    disabled={saving}
                    onClick={() => openTodo(emptyTodo(), true)}
                  />
                )}
              </Stack>
            </Stack>

            <Divider lineColor="muted" css={{ opacity: 0.25 }} />

            <Stack direction="column" spacing={3}>
              <SectionHeader
                title={t("guide.settings.resourcesTitle")}
                description={t("guide.settings.resourcesDescription", {
                  number: SPACE_GUIDE_MAX_RESOURCES
                })}
              />
              {canAddResource && recommendedChannels.length > 0 && (
                <Stack direction="column" spacing={1.5}>
                  <Stack direction="row" alignItems="flex-end" spacing={2}>
                    <Stack direction="column" spacing={0.25} flex={1}>
                      <Typography level="body-sm" fontWeight={600}>
                        {t("guide.settings.recommended")}
                      </Typography>
                      <Typography level="body-xs" textColor="muted">
                        {t("guide.settings.recommendedDescription")}
                      </Typography>
                    </Stack>
                    <Button
                      size="sm"
                      variant="plain"
                      color="primary"
                      startDecorator={<CheckIcon weight="bold" />}
                      onClick={() => setDismissedRecommendations(true)}
                    >
                      {t("guide.settings.dismissAll")}
                    </Button>
                  </Stack>
                  {recommendedChannels.map((channel) => (
                    <ItemCard
                      key={channel.id}
                      leading={
                        <ChannelEntityIcon channel={channel} size={18} />
                      }
                      title={
                        <ChannelName name={channel.name} spaceId={space.id} />
                      }
                      trailing={
                        <Button
                          size="sm"
                          color="primary"
                          onClick={() =>
                            openResource(
                              {
                                ...emptyResource(),
                                channelId: channel.id,
                                title: channel.name ?? ""
                              },
                              true
                            )
                          }
                        >
                          {t("guide.settings.add")}
                        </Button>
                      }
                    />
                  ))}
                </Stack>
              )}
              <Stack direction="column" spacing={1.5}>
                {draft.resources.map((resource) => (
                  <ItemCard
                    key={resource.key}
                    leading={
                      <ItemIcon>{channelIcon(resource.channelId)}</ItemIcon>
                    }
                    title={resource.title}
                    subtitle={inChannel(resource.channelId)}
                    trailing={
                      <EditButton
                        label={t("guide.settings.editResource")}
                        onClick={() => openResource(resource, false)}
                      />
                    }
                  />
                ))}
                {canAddResource && (
                  <DashedAddButton
                    label={t("guide.settings.addResource")}
                    disabled={saving}
                    onClick={() => openResource(emptyResource(), true)}
                  />
                )}
              </Stack>
            </Stack>

            <Divider lineColor="muted" css={{ opacity: 0.25 }} />

            <Stack direction="column" spacing={3}>
              <SectionHeader
                title={t("guide.settings.banner")}
                description={t("guide.settings.bannerHint")}
              />
              <SpaceImageField
                currentUrl={space.guideBannerUrl}
                draft={bannerDraft}
                onChange={setBannerDraft}
                disabled={saving}
                width="100%"
                height={BANNER_PREVIEW_HEIGHT}
                fallbackColor={space.bannerColor}
              />
            </Stack>
          </Stack>
          <Stack
            width={GUIDE_PREVIEW_WIDTH}
            flexShrink={0}
            position="sticky"
            top={0}
          >
            <GuidePreview
              space={space}
              draft={draft}
              bannerUrl={bannerPreviewUrl ?? space.bannerUrl}
            />
          </Stack>
        </Stack>
      </Stack>
    );
  }
);
