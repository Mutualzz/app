import type { AppStore } from "@stores/App.store";
import type { Channel } from "@stores/objects/Channel";
import { THREAD_AUTO_ARCHIVE_MINUTES } from "@mutualzz/types";

export const THREAD_AUTO_ARCHIVE_OPTIONS = THREAD_AUTO_ARCHIVE_MINUTES;

type ThreadLabel =
  | "name"
  | "settings"
  | "archive"
  | "unarchive"
  | "lock"
  | "unlock"
  | "delete"
  | "deleteTitle"
  | "deleteBody"
  | "close"
  | "leave"
  | "archivedNotice"
  | "lockedNotice"
  | "open";

export const threadLabelKey = (
  thread: Channel | null | undefined,
  label: ThreadLabel
) => (thread?.isForumPost ? `forum.topic.${label}` : `threads.${label}`);

export const threadMembersQueryKey = (threadId: string) => [
  "thread-members",
  threadId
];

export const autoArchiveLabelKey = (minutes: number) =>
  `threads.autoArchive${minutes}` as
    | "threads.autoArchive60"
    | "threads.autoArchive1440"
    | "threads.autoArchive4320"
    | "threads.autoArchive10080";

export const openThread = async (app: AppStore, threadId: string) => {
  app.setOpenThreadId(threadId);
  if (app.channels.has(threadId)) return;
  const resolved = await app.channels.resolve(threadId).catch(() => undefined);
  if (!resolved && app.openThreadId === threadId) app.setOpenThreadId(null);
};

export const errorMessage = (error: unknown, fallback: string) =>
  error && typeof error === "object" && "message" in error
    ? String((error as { message: unknown }).message || fallback)
    : fallback;
