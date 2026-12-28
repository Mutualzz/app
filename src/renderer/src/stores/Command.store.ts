import { messageFlags } from "@mutualzz/bitfield";
import { formatRestError, Snowflake } from "@mutualzz/client";
import {
  type APIApplicationCommand,
  type APIMessage,
  type APIUser,
  type GatewayInteractionDeferredPayload,
  type InteractionOptionValue,
  MessageType
} from "@mutualzz/types";
import { makeAutoObservable } from "mobx";
import i18n from "@i18n";
import type { AppStore } from "./App.store";
import type { Channel } from "./objects/Channel";
import type { Message } from "./objects/Message";

const FIRST_ANSWER_MS = 4000;
const DEFERRED_ANSWER_MS = 15 * 60 * 1000;

export interface CommandRun {
  command: APIApplicationCommand;
  bot: APIUser;
  options: { name: string; value: InteractionOptionValue }[];
}

interface WaitingCommand {
  notice: Message;
  timer: ReturnType<typeof setTimeout>;
}

type EarlyAnswer = "deferred" | "replied";

export class CommandStore {
  private readonly waiting = new Map<string, WaitingCommand>();
  private readonly earlyAnswers = new Map<string, EarlyAnswer>();
  private sendingCount = 0;

  constructor(private readonly app: AppStore) {
    makeAutoObservable<
      this,
      "app" | "waiting" | "earlyAnswers" | "sendingCount"
    >(
      this,
      { app: false, waiting: false, earlyAnswers: false, sendingCount: false },
      { autoBind: true }
    );
  }

  clear() {
    this.waiting.forEach(({ timer }) => clearTimeout(timer));
    this.waiting.clear();
    this.earlyAnswers.clear();
  }

  async run(channel: Channel, { command, bot, options }: CommandRun) {
    const notice = this.addNotice(channel, command, bot);
    this.sendingCount += 1;

    try {
      const { id } = await this.app.rest.post<{ id: string }>(
        `/channels/${channel.id}/interactions`,
        { commandId: command.id, options }
      );
      this.waitForAnswer(id, notice);
    } catch (error) {
      notice.setCommandState({
        status: "failed",
        error: formatRestError(error, i18n.t("chat:unknownError"))
      });
      throw error;
    } finally {
      this.sendingCount -= 1;
      if (this.sendingCount === 0) this.earlyAnswers.clear();
    }
  }

  handleDeferred({ id }: GatewayInteractionDeferredPayload) {
    const waiting = this.waiting.get(id);
    if (!waiting) {
      this.rememberEarly(id, "deferred");
      return;
    }
    this.startThinking(id, waiting.notice);
  }

  handleMessage(message: APIMessage) {
    const { interaction } = message;
    if (!interaction || interaction.userId !== this.app.account?.id) return;

    const waiting = this.waiting.get(interaction.id);
    if (!waiting) {
      this.rememberEarly(interaction.id, "replied");
      return;
    }

    clearTimeout(waiting.timer);
    this.waiting.delete(interaction.id);
    waiting.notice.dismiss();
  }

  private rememberEarly(id: string, answer: EarlyAnswer) {
    if (this.sendingCount > 0 && this.earlyAnswers.get(id) !== "replied")
      this.earlyAnswers.set(id, answer);
  }

  private waitForAnswer(id: string, notice: Message) {
    const earlyAnswer = this.earlyAnswers.get(id);

    if (earlyAnswer === "replied") notice.dismiss();
    else if (earlyAnswer === "deferred") this.startThinking(id, notice);
    else this.failAfter(id, notice, FIRST_ANSWER_MS);
  }

  private startThinking(id: string, notice: Message) {
    notice.setCommandState({ status: "thinking" });
    this.failAfter(id, notice, DEFERRED_ANSWER_MS);
  }

  private failAfter(id: string, notice: Message, delay: number) {
    clearTimeout(this.waiting.get(id)?.timer);

    const timer = setTimeout(
      () => notice.setCommandState({ status: "failed" }),
      delay
    );
    this.waiting.set(id, { notice, timer });
  }

  private addNotice(
    channel: Channel,
    command: APIApplicationCommand,
    bot: APIUser
  ) {
    if (channel.messages.historyWindow) channel.messages.jumpToPresent();

    const latest = channel.lastMessage?.createdAt.getTime() ?? 0;
    const notice = channel.messages.add({
      id: Snowflake.generate(),
      type: MessageType.Default,
      flags: messageFlags.Ephemeral,
      channelId: channel.id,
      spaceId: channel.spaceId ?? null,
      authorId: bot.id,
      author: bot,
      content: null,
      edited: false,
      createdAt: new Date(Math.max(Date.now(), latest + 1)),
      interaction: {
        id: "",
        userId: this.app.account!.id,
        commandName: command.name
      }
    });
    notice.setCommandState({ status: "sending" });
    return notice;
  }
}
