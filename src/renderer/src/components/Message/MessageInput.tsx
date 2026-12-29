import { missingAuthorKey } from "@utils/missingAuthor";
import { canPreviewImage, withJxlType } from "@utils/jxl";
import { useLatestRef } from "@hooks/useLatestRef";
import { markdownToPlainText } from "@components/Markdown/MarkdownRenderer/markdownParser";
import { useAppStore } from "@hooks/useStores";
import { reaction } from "mobx";
import { observer } from "mobx-react-lite";
import {
  forwardRef,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from "react";
import { type Message } from "@stores/objects/Message";
import type { Channel } from "@stores/objects/Channel";
import {
  MarkdownInput,
  type MarkdownInputHandle
} from "@components/Markdown/MarkdownInput/MarkdownInput";
import {
  ChannelType,
  GatewayOpcodes,
  HttpException,
  HttpStatusCode,
  MessageType
} from "@mutualzz/types";
import { useMutation } from "@tanstack/react-query";
import { type Editor } from "slate";
import { ReactEditor } from "slate-react";
import { recordSendFlight } from "@utils/sendFlight";
import { usePrefersReducedMotion } from "@hooks/usePrefersReducedMotion";
import { shakeAnimation } from "@components/keyframes";
import { Snowflake } from "@mutualzz/client";
import { messageFlags } from "@mutualzz/bitfield";
import { createSystemMessage } from "@utils/index";
import {
  formatRestError,
  formatSlowmodeCountdown,
  getRetryAfterSeconds,
  isAutoModBlockError
} from "@mutualzz/client";
import { Button, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import { Link } from "@components/Link";
import { Paper } from "@components/Paper";
import { TypingIndicator } from "@components/TypingIndicator";
import { type Expression } from "@stores/objects/Expression";
import {
  ClockIcon,
  EnvelopeSimpleIcon,
  ScrollIcon,
  EyeIcon,
  TimerIcon,
  FileIcon,
  EyeSlashIcon,
  PlusIcon,
  XIcon
} from "@phosphor-icons/react";
import { useMenu } from "@contexts/ContextMenu.context";
import {
  ComposerPlusMenu,
  composerPlusMenuId
} from "@components/Message/ComposerPlusMenu";
import dayjs from "dayjs";
import { useModal } from "@contexts/Modal.context";
import { PickTimeModal } from "@components/Modals/PickTimeModal";
import { CreateThreadModal } from "@components/Thread/CreateThreadModal";
import { EmailVerifyCode } from "@components/Modals/EmailVerifyCode";
import { SpaceRulesModal } from "@components/SpaceRules/SpaceRulesModal";
import { toast } from "react-toastify";
import { createScheduledMessage } from "@utils/createScheduledMessage";
import { IconButton } from "../IconButton";
import {
  CommandComposer,
  type CommandComposerHandle
} from "@components/Commands/CommandComposer";
import { useRunCommand } from "@components/Commands/useRunCommand";
import { CommandPicker } from "@components/Commands/CommandPicker";
import {
  listPickable,
  matchesName,
  type PickedCommand
} from "@components/Commands/pickedCommand";
import { useChannelCommands } from "@components/Commands/useChannelCommands";
import type { CommandRun } from "@stores/Command.store";
import { useTranslation } from "react-i18next";
import { formatBytes } from "@utils/formatBytes";
import {
  formatResetTime,
  UPLOAD_QUOTA_QUERY_KEY,
  useUploadQuota
} from "@hooks/useUploadQuota";
import {
  deleteMessageAttachments,
  getMessageAttachments,
  saveMessageAttachments
} from "@utils/messageAttachmentStorage";
import {
  ACCEPTED_MIME_TYPE_LIST,
  ACCEPTED_MIME_TYPES,
  MAX_FILE_SIZE
} from "@utils/uploadLimits";

const ACCEPTED_MIME_TYPE_SET = new Set(ACCEPTED_MIME_TYPE_LIST);

const MAX_FILES = 10;

interface Props {
  channel: Channel | null;
  message?: Message | null;
  onStopEditing?: () => void;
  onRequestEditLatest?: () => void;
}

export interface MessageInputHandle {
  addFiles: (incoming: FileList | File[] | null | undefined) => void;
}

const MAX_STICKERS = 3;
const NO_COMMANDS: PickedCommand["command"][] = [];
const NO_BOTS: PickedCommand["bot"][] = [];
const COMMAND_SEARCH = /^\/([^\s/]*(?: [^\s/]+){0,2})( ?)$/;

export const MessageInput = observer(
  forwardRef<MessageInputHandle, Props>(
    ({ channel, message, onStopEditing, onRequestEditLatest }, ref) => {
      const app = useAppStore();
      const { theme } = useTheme();
      const { t, i18n } = useTranslation("chat");
      const { t: tCommon } = useTranslation("common");
      const { openModal } = useModal();
      const { openContextMenu } = useMenu();
      const [content, setContent] = useState(message?.content ?? "");
      const [stickers, setStickers] = useState<Expression[]>([]);
      const [files, setFiles] = useState<File[]>([]);
      const [fileSpoilers, setFileSpoilers] = useState<boolean[]>([]);
      const [pendingScheduleTime, setPendingScheduleTime] =
        useState<Date | null>(null);

      const [pickedCommand, setPickedCommand] = useState<PickedCommand | null>(
        null
      );
      const [isCommandDismissed, setIsCommandDismissed] = useState(false);
      const composerRef = useRef<HTMLDivElement>(null);
      const commandComposerRef = useRef<CommandComposerHandle>(null);

      useEffect(() => {
        setPendingScheduleTime(null);
        setPickedCommand(null);
      }, [channel?.id]);

      const inputRef = useRef<MarkdownInputHandle>(null);
      const prefersReducedMotion = usePrefersReducedMotion();
      const fileInputRef = useRef<HTMLInputElement>(null);
      const typingCooldownRef = useRef<ReturnType<typeof setTimeout> | null>(
        null
      );
      const draftStateRef = useLatestRef({
        content,
        stickers,
        files,
        spoilers: fileSpoilers
      });

      const draftLoadedRef = useRef(false);

      const isDM =
        channel?.type === ChannelType.DM ||
        channel?.type === ChannelType.GroupDM;
      const isGroupDM = channel?.type === ChannelType.GroupDM;

      const relationship = isDM
        ? app.relationships.getForMe(channel.dmRecipient?.id ?? "")
        : null;

      const meId = app.account?.id;
      const iBlockedThem =
        !!relationship?.isBlocked && relationship.userId === meId;
      const theyBlockedMe =
        !!relationship?.isBlocked && relationship.userId !== meId;

      const myMember = isDM
        ? null
        : (app.spaces.get(channel?.spaceId ?? "") ?? app.spaces.active)?.members
            .me;
      const timedOutUntil = myMember?.isTimedOut ? myMember.timeoutUntil : null;
      const verificationBlock = timedOutUntil
        ? null
        : (myMember?.verificationBlock ?? null);

      const denySendingMessages = isDM
        ? !!channel?.dmRecipients.find(
            (r) => r.flags.has("System") || iBlockedThem
          )
        : !(
            app.spaces.get(channel?.spaceId ?? "") ?? app.spaces.active
          )?.members.me?.canSendMessages(channel);

      const canAttachFiles = isDM
        ? !denySendingMessages
        : !!(
            (
              app.spaces.get(channel?.spaceId ?? "") ?? app.spaces.active
            )?.members.me?.canAttachFiles(channel) ?? false
          );

      const canUseCommands =
        !message &&
        !isDM &&
        !denySendingMessages &&
        !!channel &&
        !!myMember?.canUseBotCommands(channel);
      const commandSearch =
        canUseCommands && !isCommandDismissed
          ? COMMAND_SEARCH.exec(content)
          : null;
      const startsWithSlash = content.startsWith("/");

      useEffect(() => {
        if (!startsWithSlash) setIsCommandDismissed(false);
      }, [startsWithSlash]);
      const { data: channelCommands, isLoading: loadingCommands } =
        useChannelCommands(channel, !!commandSearch);

      const pickCommand = useCallback((picked: PickedCommand) => {
        setPickedCommand(picked);
        setContent("");
      }, []);

      const composerChannelId = canUseCommands ? channel.id : null;

      useEffect(() => {
        if (!composerChannelId) return;

        return app.commands.registerComposer(composerChannelId, (picked) => {
          setPickedCommand(picked);
          setContent((text) => (COMMAND_SEARCH.test(text) ? "" : text));
        });
      }, [app, composerChannelId]);

      const cancelCommand = useCallback(() => {
        setPickedCommand(null);
        requestAnimationFrame(() => inputRef.current?.focus());
      }, []);

      const editCommandName = useCallback(
        (text: string) => {
          setContent((draft) => draft || text);
          cancelCommand();
        },
        [cancelCommand]
      );

      const commandName = commandSearch?.[1];
      const hasTypedCommandName = !!commandSearch?.[2];

      useEffect(() => {
        if (!hasTypedCommandName || !channelCommands) return;

        const matches = channelCommands.commands.flatMap((command) => {
          const bot = channelCommands.bots.find(
            ({ id }) => id === command.applicationId
          );
          return bot
            ? listPickable(command, bot).filter((picked) =>
                matchesName(picked, (name) => name === commandName)
              )
            : [];
        });
        if (matches.length === 1) pickCommand(matches[0]);
      }, [hasTypedCommandName, commandName, channelCommands, pickCommand]);

      const slowmodeApplies =
        !isDM &&
        !!channel &&
        channel.rateLimitPerUser > 0 &&
        !(
          app.spaces.get(channel.spaceId ?? "") ?? app.spaces.active
        )?.members.me?.canBypassSlowmode(channel);
      const slowmodeEndsAt = slowmodeApplies
        ? (channel?.slowmodeEndsAt ?? 0)
        : 0;
      const [slowmodeNow, setSlowmodeNow] = useState(() => Date.now());
      const [slowmodeShaking, setSlowmodeShaking] = useState(false);

      useEffect(() => {
        if (slowmodeEndsAt <= Date.now()) return;
        setSlowmodeNow(Date.now());
        const interval = window.setInterval(() => {
          const now = Date.now();
          setSlowmodeNow(now);
          if (now >= slowmodeEndsAt) window.clearInterval(interval);
        }, 1000);
        return () => window.clearInterval(interval);
      }, [slowmodeEndsAt]);

      const timeoutEndsAt =
        timedOutUntil?.getTime() ?? verificationBlock?.endsAt ?? 0;
      const [timeoutNow, setTimeoutNow] = useState(() => Date.now());

      useEffect(() => {
        if (timeoutEndsAt <= Date.now()) return;
        setTimeoutNow(Date.now());
        const interval = window.setInterval(() => {
          const now = Date.now();
          setTimeoutNow(now);
          if (now >= timeoutEndsAt) window.clearInterval(interval);
        }, 1000);
        return () => window.clearInterval(interval);
      }, [timeoutEndsAt]);

      const timeoutRemainingSeconds = Math.max(
        0,
        Math.ceil((timeoutEndsAt - timeoutNow) / 1000)
      );

      const slowmodeRemainingSeconds = Math.max(
        0,
        Math.ceil((slowmodeEndsAt - slowmodeNow) / 1000)
      );

      const selectedUploadBytes = files.reduce(
        (total, file) => total + file.size,
        0
      );
      const { data: uploadQuota } = useUploadQuota(
        channel?.id,
        files.length > 0 && canAttachFiles && !message?.editing
      );
      const isOverUploadQuota =
        !!uploadQuota &&
        !uploadQuota.exempt &&
        selectedUploadBytes > uploadQuota.remaining;
      const uploadQuotaOverText = uploadQuota
        ? t("composer.uploadQuotaOver", {
            remaining: formatBytes(uploadQuota.remaining),
            time: formatResetTime(uploadQuota.resetsAt, i18n.language)
          })
        : "";

      useEffect(() => {
        app.pushComposer();
        return () => app.popComposer();
      }, [app]);

      useEffect(() => {
        const accountId = app.account?.id;
        const channelId = channel?.id;

        if (!accountId || !channelId || message) return;

        draftLoadedRef.current = false;
        app.setReplyingTo(null);

        let cancelled = false;

        const loadDraft = async () => {
          await app.drafts.ready;

          if (cancelled) return;

          const draft = app.drafts.getMessageDraft(accountId, channelId);
          const draftContent = draft?.content ?? "";

          setContent(draftContent);
          inputRef.current?.setMarkdown(draftContent, { focus: true });

          const [storedAttachments, storedStickers] = await Promise.all([
            getMessageAttachments(accountId, channelId),
            Promise.all(
              (draft?.stickerIds ?? []).map((id) =>
                app.expressions.resolve(id).catch(() => undefined)
              )
            )
          ]);

          if (cancelled) return;

          setStickers(storedStickers.filter((s): s is Expression => !!s));
          if (canAttachFiles) {
            setFiles(storedAttachments.map((a) => a.file));
            setFileSpoilers(storedAttachments.map((a) => a.spoiler));
          } else {
            setFiles([]);
            setFileSpoilers([]);
          }

          draftLoadedRef.current = true;
        };

        void loadDraft();

        return () => {
          cancelled = true;

          if (!draftLoadedRef.current) return;

          const current = draftStateRef.current;
          const attachmentIds = current.files.map(() => Snowflake.generate());

          app.drafts.saveMessageDraft(accountId, channelId, {
            content: current.content,
            stickerIds: current.stickers.map((s) => s.id),
            attachmentIds
          });

          if (current.files.length === 0) {
            void deleteMessageAttachments(accountId, channelId);
            return;
          }

          void saveMessageAttachments(
            accountId,
            channelId,
            current.files.map((file, index) => ({
              id: attachmentIds[index],
              file,
              name: file.name,
              type: file.type,
              size: file.size,
              spoiler: current.spoilers[index] ?? false
            }))
          );
        };
      }, [app, canAttachFiles, channel?.id, message, draftStateRef]);

      useEffect(() => {
        const accountId = app.account?.id;
        const channelId = channel?.id;

        if (!accountId || !channelId || message || !draftLoadedRef.current)
          return;

        const timer = window.setTimeout(() => {
          const current = draftStateRef.current;
          const attachmentIds = current.files.map(() => Snowflake.generate());

          app.drafts.saveMessageDraft(accountId, channelId, {
            content: current.content,
            stickerIds: current.stickers.map((sticker) => sticker.id),
            attachmentIds
          });

          void saveMessageAttachments(
            accountId,
            channelId,
            current.files.map((file, index) => ({
              id: attachmentIds[index],
              file,
              name: file.name,
              type: file.type,
              size: file.size,
              spoiler: current.spoilers[index] ?? false
            }))
          );
        }, 300);

        return () => window.clearTimeout(timer);
      }, [
        app,
        channel?.id,
        content,
        fileSpoilers,
        files,
        message,
        stickers,
        draftStateRef
      ]);

      useEffect(() => {
        setContent(message?.content ?? "");
      }, [message?.content, message?.id]);

      useEffect(() => {
        requestAnimationFrame(() => {
          if (denySendingMessages && !message) return;
          inputRef.current?.focus();
        });
      }, [denySendingMessages, message, message?.editing, message?.id]);

      useEffect(() => {
        if (!message && app.replyingTo) {
          requestAnimationFrame(() => inputRef.current?.focus());
        }
      }, [app.replyingTo, message]);

      useEffect(() => {
        if (message) return;
        return reaction(
          () => channel?.messages.all.some((m) => m.editing) ?? false,
          (isEditing, prevIsEditing) => {
            if (prevIsEditing && !isEditing) {
              requestAnimationFrame(() => inputRef.current?.focus());
            }
          }
        );
      }, [channel, message]);

      useEffect(() => {
        return () => clearTimeout(typingCooldownRef.current!);
      }, []);

      const previewUrls = useMemo(
        () =>
          files.map((f) =>
            canPreviewImage(f) ? URL.createObjectURL(f) : null
          ),
        [files]
      );
      useEffect(
        () => () =>
          previewUrls.forEach((url) => url && URL.revokeObjectURL(url)),
        [previewUrls]
      );

      const triggerTyping = () => {
        if (!channel || message?.editing) return;
        if (app.settings?.sendTypingIndicators === false) return;
        if (typingCooldownRef.current) return;
        void app.gateway.send({
          op: GatewayOpcodes.TypingStart,
          d: { channelId: channel.id }
        });
        typingCooldownRef.current = setTimeout(() => {
          typingCooldownRef.current = null;
        }, 8_000);
      };

      const stopTyping = () => {
        clearTimeout(typingCooldownRef.current!);
        typingCooldownRef.current = null;
      };

      const { mutate: sendEmailCode, isPending: sendingEmailCode } =
        useMutation({
          mutationKey: ["emailVerification", app.account?.id],
          mutationFn: () => app.rest.post("/@me/send-email-code"),
          onSuccess: () => openModal("email-verification", <EmailVerifyCode />),
          onError: (error: HttpException) => toast.error(error.message)
        });

      const { mutate: sendMessage } = useMutation({
        mutationKey: ["send-message", channel?.id],
        mutationFn: async ({
          editor,
          contentOverride
        }: {
          editor?: Editor | null;
          contentOverride?: string;
        }) => {
          if (!app.account) return null;
          if (!channel) return null;

          stopTyping();

          const trimmed = (contentOverride ?? content).trim();
          const original = (message?.content ?? "").trim();
          const isEditing = !!message;

          if (
            !isEditing &&
            !trimmed &&
            stickers.length === 0 &&
            files.length === 0
          )
            return null;

          if (isEditing && trimmed === original) {
            onStopEditing?.();
            return null;
          }

          if (message) {
            onStopEditing?.();
            const updated = await message.edit(trimmed);
            return updated;
          }

          if (isOverUploadQuota && canAttachFiles && files.length > 0) {
            toast.error(uploadQuotaOverText);
            return null;
          }

          if (pendingScheduleTime) {
            await scheduleAt(pendingScheduleTime, trimmed, editor ?? null);
            return null;
          }

          if (slowmodeRemainingSeconds > 0) {
            if (!prefersReducedMotion) setSlowmodeShaking(true);
            return null;
          }

          const nonce = Snowflake.generate();
          const stickerIds = stickers.map((s) => s.id);
          const replyingTo = app.replyingTo;
          const repliedToId = replyingTo?.id;
          const mentionReply = app.replyMention;
          const pendingFiles = canAttachFiles ? files.slice() : [];
          const pendingSpoilers = canAttachFiles ? fileSpoilers.slice() : [];
          const contentSnapshot = trimmed;

          const author = app.account.raw;

          const pendingAttachments = pendingFiles.map((f) => ({
            name: f.name,
            size: f.size,
            type: f.type,
            previewUrl: canPreviewImage(f) ? URL.createObjectURL(f) : undefined
          }));

          const flightEditor = inputRef.current?.editor;
          if (
            flightEditor &&
            !prefersReducedMotion &&
            !channel.messages.historyWindow
          )
            recordSendFlight(
              nonce,
              ReactEditor.toDOMNode(flightEditor, flightEditor)
            );

          if (channel.messages.historyWindow) channel.messages.jumpToPresent();

          const msg = app.queue.add({
            id: nonce,
            content: trimmed,
            author,
            authorId: author.id,
            channelId: channel.id,
            spaceId: channel.spaceId ?? null,
            createdAt: new Date().toISOString(),
            type: repliedToId ? MessageType.Reply : MessageType.Default,
            expressionIds: stickerIds,
            expressions: stickers.map((s) => s.toJSON()),
            repliedToId,
            repliedTo: replyingTo ?? undefined,
            pendingAttachments
          });

          app.setReplyingTo(null);
          setContent("");
          setStickers([]);
          setFiles([]);
          setFileSpoilers([]);

          editor?.select({ anchor: editor.start([]), focus: editor.end([]) });
          editor?.removeNodes();
          editor?.delete();
          editor?.insertNode({ type: "line", children: [{ text: "" }] });

          if (slowmodeApplies) channel.startSlowmode();

          const failQueued = async (err: unknown) => {
            const retryAfterSeconds = getRetryAfterSeconds(err);
            if (retryAfterSeconds) channel.startSlowmode(retryAfterSeconds);
            else if (slowmodeApplies) channel.clearSlowmode();

            if (isAutoModBlockError(err)) {
              msg.delete();
              return;
            }

            const error = formatRestError(err, t("unknownError"));
            msg.fail(error);
            const sysMessage = await createSystemMessage(
              app,
              channel.id,
              error,
              messageFlags.Ephemeral
            );
            if (sysMessage) channel.messages.add(sysMessage);
          };

          try {
            if (contentSnapshot.length >= 2000)
              throw new HttpException(
                HttpStatusCode.Forbidden,
                t("messageTooLong")
              );

            if (isDM && theyBlockedMe)
              throw new HttpException(
                HttpStatusCode.Forbidden,
                t("cannotMessagePerson")
              );

            if (pendingFiles.length > 0) {
              const formData = new FormData();
              if (contentSnapshot) formData.append("content", contentSnapshot);
              formData.append("nonce", nonce);
              if (stickerIds.length > 0)
                stickerIds.forEach((id) =>
                  formData.append("expressionIds[]", id)
                );
              if (repliedToId) {
                formData.append("repliedToId", repliedToId);
                formData.append("mentionReply", String(mentionReply));
              }
              pendingFiles.forEach((f, index) => {
                formData.append("attachments", f);
                formData.append(
                  "attachmentSpoilers[]",
                  String(pendingSpoilers[index] ?? false)
                );
              });

              const result = await channel.sendMessage(formData, msg);
              void app.queryClient.invalidateQueries({
                queryKey: UPLOAD_QUOTA_QUERY_KEY
              });

              app.drafts.deleteMessageDraft(String(app.account.id), channel.id);
              void deleteMessageAttachments(String(app.account.id), channel.id);

              return result;
            }

            const result = await channel.sendMessage(
              {
                content: contentSnapshot,
                nonce,
                ...(stickerIds.length > 0 ? { expressionIds: stickerIds } : {}),
                ...(repliedToId ? { repliedToId, mentionReply } : {})
              },
              msg
            );

            app.drafts.deleteMessageDraft(String(app.account.id), channel.id);
            void deleteMessageAttachments(String(app.account.id), channel.id);

            return result;
          } catch (err) {
            await failQueued(err);
            throw err;
          }
        },
        onError: async (err: unknown) => {
          if (!message || isAutoModBlockError(err)) return;
          const error = formatRestError(err, t("unknownError"));
          const sysMessage = await createSystemMessage(
            app,
            channel?.id ?? "",
            error,
            messageFlags.Ephemeral
          );
          if (sysMessage) channel?.messages.add(sysMessage);
        }
      });

      const onChange = (value: string) => setContent(value);

      const startCommand = useRunCommand();
      const runCommand = (run: CommandRun) => {
        if (!channel) return;

        if (slowmodeRemainingSeconds > 0) {
          if (!prefersReducedMotion) setSlowmodeShaking(true);
          return;
        }

        startCommand(channel, run, cancelCommand);
      };

      const handleSelectSticker = (sticker: Expression) => {
        setStickers((prev) => {
          if (prev.some((s) => s.id === sticker.id)) return prev;
          if (prev.length >= MAX_STICKERS) return prev;
          return [...prev, sticker];
        });
      };
      const handleRemoveSticker = (stickerId: string) => {
        setStickers((prev) => prev.filter((s) => s.id !== stickerId));
      };

      const addFiles = (incoming: FileList | File[] | null | undefined) => {
        if (incoming && commandComposerRef.current?.addFiles([...incoming]))
          return;

        if (
          !incoming ||
          message?.editing ||
          denySendingMessages ||
          !canAttachFiles
        )
          return;

        const picked = Array.from(incoming)
          .map(withJxlType)
          .filter(
            (file) => !file.type || ACCEPTED_MIME_TYPE_SET.has(file.type)
          );
        if (picked.length === 0) return;

        const combined = [...files, ...picked].slice(0, MAX_FILES);
        if (combined.some((file) => file.size > MAX_FILE_SIZE)) return;

        setFiles(combined);
        setFileSpoilers((spoilers) =>
          combined.map((_, index) => spoilers[index] ?? false)
        );
      };

      const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const picked = e.target.files;
        addFiles(picked);
      };

      const handleRemoveFile = (index: number) => {
        setFiles((prev) => prev.filter((_, i) => i !== index));
        setFileSpoilers((prev) => prev.filter((_, i) => i !== index));
      };

      const toggleFileSpoiler = (index: number) => {
        setFileSpoilers((prev) =>
          prev.map((spoiler, i) => (i === index ? !spoiler : spoiler))
        );
      };

      const canAcceptFileDrops =
        !message?.editing && !denySendingMessages && canAttachFiles;

      useImperativeHandle(ref, () => ({ addFiles }));

      const onStopEdit = (e?: KeyboardEvent) => {
        e?.preventDefault();
        message?.setEditing(false);
        onStopEditing?.();
      };

      const onKeyDown = (e: KeyboardEvent, editor: Editor) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          sendMessage({ editor });
          return;
        }

        if (e.key === "Escape") {
          if (message) {
            onStopEdit(e);
            return;
          }
          if (app.replyingTo) {
            app.setReplyingTo(null);
            return;
          }
        }

        if (
          e.key === "ArrowUp" &&
          !message &&
          !content.trim() &&
          stickers.length === 0
        ) {
          e.preventDefault();
          const lastTyped =
            canUseCommands && app.commands.getLastTyped(channel.id);
          if (lastTyped) pickCommand(lastTyped);
          else onRequestEditLatest?.();
          return;
        }

        const isTypingCommand =
          canUseCommands && (!!commandSearch || (e.key === "/" && !content));
        if (!isTypingCommand) triggerTyping();
      };

      const placeholder = (() => {
        if (denySendingMessages) {
          if (timedOutUntil)
            return t("composer.placeholder.timedOut", {
              date: dayjs(timedOutUntil).format("MMM D, YYYY h:mm A")
            });
          if (verificationBlock)
            return verificationBlock.reason === "rules"
              ? t("composer.placeholder.acceptRules")
              : verificationBlock.reason === "email"
                ? t("composer.placeholder.verifyEmail")
                : t("composer.placeholder.verificationWait");
          return isDM
            ? t("composer.placeholder.blocked")
            : t("composer.placeholder.noPermission");
        }
        if (isDM) {
          if (isGroupDM) {
            const name = channel?.name;
            return name
              ? t("composer.placeholder.dm", { name })
              : t("composer.placeholder.groupFallback");
          }
          const name = channel?.dmRecipient?.displayName;
          return name
            ? t("composer.placeholder.dm", { name })
            : t("composer.placeholder.dmFallback");
        }
        const channelName = markdownToPlainText(channel?.name);
        return channelName
          ? t("composer.placeholder.channel", { channel: channelName })
          : t("composer.placeholder.channelFallback");
      })();

      const replyingTo = !message && app.replyingTo;
      const hasUploadTray = files.length > 0 && !message?.editing;
      const hasWallpaper = Boolean(theme.backgroundImageUrl);
      const composerElevation = app.settings?.preferEmbossed ? 5 : 1;

      const typingIndicator = !message?.editing && channel && (
        <TypingIndicator channelId={channel.id} />
      );

      const uploadTray = hasUploadTray && (
        <Paper
          surfaceRole={hasWallpaper ? "card" : undefined}
          elevation={hasWallpaper ? 0 : composerElevation}
          px={1.25}
          pt={2.5}
          pb={0}
          borderTopLeftRadius={6}
          borderTopRightRadius={6}
          borderBottomLeftRadius={0}
          borderBottomRightRadius={0}
          display="block"
        >
          <Stack
            direction="row"
            spacing={0.75}
            pb={1}
            css={{
              overflowX: "auto",
              borderBottom: `1px solid ${theme.colors.surface}`,
              "&::-webkit-scrollbar": { height: 3 },
              "&::-webkit-scrollbar-thumb": {
                borderRadius: 2,
                background: theme.colors.surface
              }
            }}
          >
            {files.map((file, index) => {
              const isImage = file.type.startsWith("image/");
              const isVideo = file.type.startsWith("video/");
              const isSpoiler = fileSpoilers[index] ?? false;
              const previewUrl = previewUrls[index];
              const canMarkSpoiler = isImage || isVideo;

              return (
                <div key={index} css={{ position: "relative", flexShrink: 0 }}>
                  {isImage && previewUrl ? (
                    <Paper
                      borderRadius={8}
                      width={64}
                      height={64}
                      overflow="hidden"
                    >
                      <img
                        src={previewUrl}
                        alt={file.name}
                        css={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          filter: isSpoiler ? "blur(12px)" : undefined
                        }}
                      />
                    </Paper>
                  ) : (
                    <Paper
                      direction="row"
                      alignItems="center"
                      spacing={0.5}
                      p={0.75}
                      borderRadius={8}
                      elevation={app.settings?.preferEmbossed ? 5 : 1}
                      maxWidth={160}
                      minWidth={120}
                      height="100%"
                    >
                      <FileIcon
                        size={16}
                        color={theme.colors.info}
                        css={{ flexShrink: 0 }}
                      />
                      <Stack
                        spacing={0}
                        direction="column"
                        flex={1}
                        minWidth={0}
                      >
                        <Typography
                          level="body-xs"
                          fontWeight="semiBold"
                          overflow="hidden"
                          textOverflow="ellipsis"
                          whiteSpace="nowrap"
                        >
                          {file.name}
                        </Typography>
                        <Typography level="body-xs" textColor="muted">
                          {formatBytes(file.size)}
                        </Typography>
                      </Stack>
                    </Paper>
                  )}
                  {canMarkSpoiler && (
                    <IconButton
                      variant="solid"
                      size="sm"
                      color={isSpoiler ? "warning" : "neutral"}
                      onClick={() => toggleFileSpoiler(index)}
                      css={{
                        position: "absolute",
                        bottom: 0,
                        left: 0,
                        zIndex: 1,
                        minWidth: 16,
                        width: 16,
                        height: 16
                      }}
                      title={t("composer.markAsSpoiler")}
                    >
                      <EyeSlashIcon size={8} weight="fill" />
                    </IconButton>
                  )}
                  <IconButton
                    variant="solid"
                    size="sm"
                    color="danger"
                    onClick={() => handleRemoveFile(index)}
                    css={{
                      position: "absolute",
                      top: 0,
                      right: -2,
                      zIndex: 1,
                      minWidth: 16,
                      width: 16,
                      height: 16
                    }}
                    title={t("composer.removeAttachment")}
                  >
                    <XIcon size={8} />
                  </IconButton>
                </div>
              );
            })}
          </Stack>
          {uploadQuota && !uploadQuota.exempt && (
            <Typography
              level="body-xs"
              textColor={isOverUploadQuota ? undefined : "muted"}
              py={0.75}
              css={
                isOverUploadQuota ? { color: theme.colors.danger } : undefined
              }
            >
              {isOverUploadQuota
                ? uploadQuotaOverText
                : t("composer.uploadQuotaLeft", {
                    remaining: formatBytes(uploadQuota.remaining),
                    limit: formatBytes(uploadQuota.limit)
                  })}
            </Typography>
          )}
        </Paper>
      );

      const scheduledHereCount = channel
        ? app.scheduledMessages.forChannel(channel.id).length
        : 0;

      const scheduledNotice = scheduledHereCount > 0 && !message?.editing && (
        <Typography level="body-xs" textColor="muted" px={2} pb={0.75}>
          {t("scheduledMessages.channelNotice", { count: scheduledHereCount })}
        </Typography>
      );

      const timeoutNotice = timeoutRemainingSeconds > 0 &&
        !message?.editing && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.75}
            ml="auto"
            css={{ flexShrink: 0 }}
          >
            <TimerIcon size={16} color={theme.colors.danger} />
            <Typography
              textColor="secondary"
              css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
            >
              {t(
                timedOutUntil
                  ? "composer.timeoutEndsIn"
                  : "composer.verificationEndsIn",
                { time: formatSlowmodeCountdown(timeoutRemainingSeconds) }
              )}
            </Typography>
          </Stack>
        );

      const verifyEmailNotice = verificationBlock?.reason === "email" &&
        !message?.editing && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            ml="auto"
            css={{ flexShrink: 0 }}
          >
            <EnvelopeSimpleIcon size={16} color={theme.colors.warning} />
            <Typography
              textColor="secondary"
              css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
            >
              {t("composer.verifyEmailNotice")}
            </Typography>
            <Button
              size="sm"
              variant="soft"
              color="primary"
              disabled={sendingEmailCode}
              onClick={() => sendEmailCode()}
            >
              {t("composer.verifyEmail")}
            </Button>
          </Stack>
        );

      const rulesSpace =
        verificationBlock?.reason === "rules" && channel?.spaceId
          ? app.spaces.get(channel.spaceId)
          : null;
      const rulesNotice = rulesSpace && !message?.editing && (
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          ml="auto"
          css={{ flexShrink: 0 }}
        >
          <ScrollIcon size={16} color={theme.colors.primary} />
          <Typography
            textColor="secondary"
            css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
          >
            {t("composer.rulesNotice")}
          </Typography>
          <Button
            size="sm"
            variant="soft"
            color="primary"
            onClick={() =>
              openModal("space-rules", <SpaceRulesModal space={rulesSpace} />)
            }
          >
            {t("composer.readRules")}
          </Button>
        </Stack>
      );

      const previewSpaceId = channel?.spaceId ?? null;
      const previewTarget = channel?.isThread
        ? (channel.parent ?? null)
        : (channel ?? null);
      const previewNotice = previewSpaceId &&
        previewTarget &&
        !message?.editing &&
        app.channelFollows.isHidden(previewSpaceId, previewTarget) && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            ml="auto"
            css={{ flexShrink: 0 }}
          >
            <EyeIcon size={16} color={theme.typography.colors.secondary} />
            <Typography
              textColor="secondary"
              css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
            >
              {t("composer.previewNotice")}
            </Typography>
            <Button
              size="sm"
              variant="soft"
              color="primary"
              onClick={() =>
                app.channelFollows
                  .setFollowed(previewSpaceId, previewTarget, true)
                  .catch(() => toast.error(t("composer.followFailed")))
              }
            >
              {t("composer.follow")}
            </Button>
          </Stack>
        );

      const slowmodeNotice = slowmodeApplies && !message?.editing && (
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.75}
          ml="auto"
          css={{ flexShrink: 0 }}
        >
          <ClockIcon size={16} color={theme.typography.colors.secondary} />
          <Typography
            textColor="secondary"
            css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
          >
            {slowmodeRemainingSeconds > 0
              ? t("composer.slowmodeWait", {
                  time: formatSlowmodeCountdown(slowmodeRemainingSeconds)
                })
              : t("composer.slowmodeOn")}
          </Typography>
        </Stack>
      );

      const statusRow = !message?.editing &&
        (timeoutNotice ||
          rulesNotice ||
          verifyEmailNotice ||
          previewNotice ||
          slowmodeNotice ||
          (app.settings?.showTypingIndicators !== false &&
            app.typing.areTyping(channel?.id ?? ""))) && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={2}
            px={1.25}
            py={1}
          >
            {typingIndicator}
            {timeoutNotice ||
              rulesNotice ||
              verifyEmailNotice ||
              previewNotice ||
              slowmodeNotice}
          </Stack>
        );

      const resetComposer = (editor: Editor | null) => {
        if (!app.account || !channel) return;

        app.setReplyingTo(null);
        setContent("");
        setStickers([]);
        setFiles([]);
        setFileSpoilers([]);

        editor?.select({ anchor: editor.start([]), focus: editor.end([]) });
        editor?.removeNodes();
        editor?.delete();
        editor?.insertNode({ type: "line", children: [{ text: "" }] });

        app.drafts.deleteMessageDraft(String(app.account.id), channel.id);
        void deleteMessageAttachments(String(app.account.id), channel.id);
      };

      const scheduleAt = async (
        time: Date,
        messageContent: string,
        editor: Editor | null
      ) => {
        if (!channel) return false;

        try {
          await createScheduledMessage(app, channel.id, {
            content: messageContent,
            stickerIds: stickers.map((sticker) => sticker.id),
            files: canAttachFiles ? files.slice() : [],
            spoilers: canAttachFiles ? fileSpoilers.slice() : [],
            repliedToId: app.replyingTo?.id,
            mentionReply: app.replyMention,
            scheduledFor: time
          });
          resetComposer(editor);
          setPendingScheduleTime(null);
          toast.success(
            t("scheduledMessages.scheduledToast", {
              time: dayjs(time).format("ddd, MMM D · h:mm A")
            })
          );
          return true;
        } catch (error) {
          toast.error(formatRestError(error, t("unknownError")));
          return false;
        }
      };

      const threadCreator = channel?.space?.members.me;
      const canCreateThread =
        channel?.type === ChannelType.Text &&
        !!threadCreator?.canCreateThread(channel);

      const openCreateThread = () => {
        if (!channel) return;
        openModal(
          `create-thread-${channel.id}`,
          <CreateThreadModal parent={channel} />
        );
      };

      const openCustomSchedule = () => {
        if (!channel) return;

        const modalId = `schedule-message-${channel.id}`;
        openModal(
          modalId,
          <PickTimeModal
            modalId={modalId}
            title={t("scheduledMessages.pickTitle")}
            confirmLabel={t("scheduledMessages.setTime")}
            showPresets={false}
            initial={pendingScheduleTime ?? undefined}
            onConfirm={async (time) => {
              setPendingScheduleTime(time);
              requestAnimationFrame(() => inputRef.current?.focus());
              return true;
            }}
          />
        );
      };

      const scheduleBanner = pendingScheduleTime && !message?.editing && (
        <Paper
          surfaceRole={hasWallpaper ? "card" : undefined}
          direction="row"
          alignItems="center"
          spacing={1}
          px={1.5}
          py={0.75}
          borderTopLeftRadius={hasUploadTray || replyingTo ? 0 : 6}
          borderTopRightRadius={hasUploadTray || replyingTo ? 0 : 6}
          borderBottomLeftRadius={0}
          borderBottomRightRadius={0}
          elevation={hasWallpaper ? 0 : composerElevation}
        >
          <Typography
            level="body-xs"
            textColor="secondary"
            flex="1 1 auto"
            onClick={openCustomSchedule}
            css={{ cursor: "pointer" }}
          >
            {t("scheduledMessages.schedulingBanner", {
              time: dayjs(pendingScheduleTime).format("MMMM D [at] h:mm A")
            })}
          </Typography>
          <IconButton
            variant="plain"
            size="sm"
            onClick={() => setPendingScheduleTime(null)}
            title={t("scheduledMessages.cancelScheduling")}
          >
            <XIcon size={14} />
          </IconButton>
        </Paper>
      );

      const openPlusMenu = (event: React.MouseEvent<HTMLElement>) => {
        if (!channel) return;

        const rect = event.currentTarget.getBoundingClientRect();
        openContextMenu(
          event,
          { type: "custom", id: composerPlusMenuId(channel.id) },
          null,
          { x: Math.round(rect.left), y: Math.round(rect.top - 8) }
        );
      };

      const replyBanner = replyingTo && (
        <Paper
          surfaceRole={hasWallpaper ? "card" : undefined}
          direction="row"
          alignItems="center"
          spacing={1}
          px={1.5}
          py={0.75}
          borderTopLeftRadius={hasUploadTray ? 0 : 6}
          borderTopRightRadius={hasUploadTray ? 0 : 6}
          borderBottomLeftRadius={0}
          borderBottomRightRadius={0}
          elevation={hasWallpaper ? 0 : composerElevation}
        >
          <Typography level="body-xs" textColor="secondary" flex="1 1 auto">
            {t("reply.banner", {
              name:
                replyingTo.author?.displayName ??
                t(missingAuthorKey(replyingTo))
            })}
          </Typography>
          {replyingTo.authorId !== app.account?.id && (
            <Typography
              level="body-xs"
              fontWeight="bold"
              textColor={app.replyMention ? "accent" : "secondary"}
              onClick={() => app.setReplyMention(!app.replyMention)}
              css={{
                cursor: "pointer",
                userSelect: "none",
                whiteSpace: "nowrap"
              }}
            >
              {app.replyMention
                ? t("composer.mentionOn")
                : t("composer.mentionOff")}
            </Typography>
          )}
          <IconButton
            variant="plain"
            size="sm"
            onClick={() => app.setReplyingTo(null)}
            title={t("edit.cancelReplyA11y")}
          >
            <XIcon size={14} />
          </IconButton>
        </Paper>
      );

      const inputContent = (
        <Paper
          surfaceRole={hasWallpaper ? "composer" : undefined}
          p={1.75}
          elevation={hasWallpaper ? 0 : composerElevation}
          borderTopLeftRadius={
            replyingTo || scheduleBanner || hasUploadTray ? 0 : 6
          }
          borderTopRightRadius={
            replyingTo || scheduleBanner || hasUploadTray ? 0 : 6
          }
          borderBottomLeftRadius={6}
          borderBottomRightRadius={6}
          display="block"
          mb={0}
        >
          {stickers.length > 0 && (
            <Stack
              direction="row"
              spacing={1}
              mb={1}
              flexWrap="wrap"
              borderBottom={`1px solid ${theme.colors.surface}`}
            >
              {stickers.map((sticker) => (
                <Stack
                  key={sticker.id}
                  position="relative"
                  alignItems="center"
                  justifyContent="center"
                >
                  <img
                    src={sticker.url}
                    alt={sticker.name}
                    css={{ width: 80, height: 80, objectFit: "contain" }}
                  />
                  <IconButton
                    variant="plain"
                    size="sm"
                    onClick={() => handleRemoveSticker(sticker.id)}
                    css={{ position: "absolute", top: -4, right: -4 }}
                    title={t("composer.removeSticker")}
                  >
                    <XIcon size={14} />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
          )}
          {pickedCommand ? (
            <CommandComposer
              key={`${pickedCommand.command.id}-${pickedCommand.fullName}`}
              {...pickedCommand}
              ref={commandComposerRef}
              channel={channel}
              space={channel?.space}
              onRun={runCommand}
              onCancel={cancelCommand}
              onEditName={editCommandName}
            />
          ) : (
            <MarkdownInput
              autoFocus
              color="success"
              value={content}
              variant="plain"
              ref={inputRef}
              emoticons={app.settings?.convertEmoticons ?? true}
              onChange={onChange}
              placeholder={message?.editing ? message.content : placeholder}
              onKeyDown={onKeyDown}
              onSendMessage={(msg) =>
                sendMessage({
                  editor: inputRef.current?.editor ?? null,
                  contentOverride: msg
                })
              }
              onPasteFiles={canAcceptFileDrops ? addFiles : undefined}
              onSelectSticker={handleSelectSticker}
              disabled={denySendingMessages && !message}
              emojiPicker={
                !denySendingMessages && (app.settings?.showEmojiPicker ?? true)
              }
              gifPicker={
                !denySendingMessages &&
                !message?.editing &&
                (app.settings?.showGifPicker ?? true)
              }
              stickerPicker={
                !denySendingMessages &&
                !message?.editing &&
                (app.settings?.showStickerPicker ?? true)
              }
              gifTab={!denySendingMessages && !message?.editing}
              stickerTab={!denySendingMessages && !message?.editing}
              hoverToolbar={app.settings?.showMarkdownToolbar ?? true}
              startContent={
                !message?.editing && !denySendingMessages && channel ? (
                  <Stack alignItems="center" justifyContent="center" mr={2.5}>
                    {canAttachFiles && (
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept={ACCEPTED_MIME_TYPES}
                        onChange={handleFileChange}
                        css={{ display: "none" }}
                      />
                    )}
                    <IconButton
                      variant="plain"
                      onClick={openPlusMenu}
                      shape="rounded"
                    >
                      <PlusIcon />
                    </IconButton>
                    <ComposerPlusMenu
                      channelId={channel.id}
                      canAttachFiles={canAttachFiles}
                      onUploadFile={() => fileInputRef.current?.click()}
                      onSchedule={(time) => setPendingScheduleTime(time)}
                      onScheduleCustom={openCustomSchedule}
                      onCreateThread={
                        canCreateThread ? openCreateThread : undefined
                      }
                    />
                  </Stack>
                ) : undefined
              }
            />
          )}
        </Paper>
      );

      return message?.editing ? (
        <Stack
          direction="column"
          spacing={1.25}
          css={{ fontSize: "calc(1em * var(--chat-font-scale, 1))" }}
        >
          {inputContent}
          <Typography level="body-xs" textColor="secondary">
            {t("composer.editHintEscapeTo")}{" "}
            <Link textColor="accent" onClick={() => onStopEdit()}>
              {tCommon("cancel")}
            </Link>{" "}
            • {t("composer.editHintEnterTo")}{" "}
            <Link
              textColor="accent"
              onClick={() => sendMessage({ editor: null })}
            >
              {tCommon("save")}
            </Link>
          </Typography>
        </Stack>
      ) : (
        <Stack
          direction="column"
          spacing={0}
          ml={hasWallpaper ? 0 : 1.25}
          mr={hasWallpaper ? 0 : 1.75}
          mb={hasWallpaper ? 0 : 3.5}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setSlowmodeShaking(false);
          }}
          css={{
            flexShrink: 0,
            fontSize: "calc(1em * var(--chat-font-scale, 1))",
            animation: slowmodeShaking
              ? `${shakeAnimation} 0.4s ease`
              : undefined
          }}
        >
          {statusRow}
          {uploadTray}
          {scheduledNotice}
          {replyBanner}
          {scheduleBanner}
          <div ref={composerRef} css={{ position: "relative" }}>
            {commandSearch && !pickedCommand && (
              <CommandPicker
                channel={channel}
                search={commandSearch[1]}
                commands={channelCommands?.commands ?? NO_COMMANDS}
                bots={channelCommands?.bots ?? NO_BOTS}
                isLoading={loadingCommands}
                composerRef={composerRef}
                onPick={pickCommand}
                onClose={() => setIsCommandDismissed(true)}
              />
            )}
            {inputContent}
          </div>
        </Stack>
      );
    }
  )
);
