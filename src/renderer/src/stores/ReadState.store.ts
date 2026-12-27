import { type APIReadState, ReadStateType, type Snowflake } from "@mutualzz/types";
import type { PatchChannelNotificationSettings } from "@mutualzz/validators";
import { makeAutoObservable, observable } from "mobx";
import { ReadState } from "@stores/objects/ReadState";
import type { AppStore } from "@stores/App.store";

interface AckPayload {
  channelId: Snowflake;
  lastMessageId: Snowflake;
  type: ReadStateType;
}

export class ReadStateStore {
  private states = observable.map<Snowflake, ReadState>();

  constructor(private readonly app: AppStore) {
    makeAutoObservable(this, { get: false }, { autoBind: true });
  }

  addAll(states: APIReadState[]) {
    for (const state of states) {
      const existing = this.states.get(state.id);
      if (existing) existing.mergeFromServer(state);
      else this.states.set(state.id, new ReadState(this.app, state));
    }
  }

  get(channelId: string): ReadState | undefined {
    return this.states.get(channelId);
  }

  ensure(channelId: Snowflake): ReadState {
    const existing = this.states.get(channelId);
    if (existing) return existing;

    const created = new ReadState(this.app, {
      id: channelId,
      lastMessageId: null,
      lastAckedId: null,
      notificationsCursor: null,
      mentionCount: 0,
      badgeCount: 0,
      lastPinTimestamp: null,
      flags: 0n,
      type: ReadStateType.Messages,
      notificationLevel: null,
      mutedUntil: null,
    });
    this.states.set(channelId, created);
    return created;
  }

  updateLocal(channelId: Snowflake, lastMessageId: Snowflake) {
    const existing = this.states.get(channelId);
    if (existing) {
      existing.update({
        lastMessageId,
        lastAckedId: lastMessageId,
        mentionCount: 0,
      });
    } else {
      this.states.set(
        channelId,
        new ReadState(this.app, {
          id: channelId,
          lastMessageId,
          lastAckedId: lastMessageId,
          notificationsCursor: null,
          mentionCount: 0,
          badgeCount: 0,
          lastPinTimestamp: null,
          flags: 0n,
          type: ReadStateType.Messages,
          notificationLevel: null,
          mutedUntil: null,
        }),
      );
    }
  }

  ack(channelId: Snowflake, lastMessageId: Snowflake) {
    this.updateLocal(channelId, lastMessageId);

    return this.app.rest.post(
      `/channels/${channelId}/messages/${lastMessageId}/ack`,
    );
  }

  ackBulk(payload: AckPayload[]) {
    return this.app.rest.post("/channels/ack-bulk", {
      readStates: payload,
    });
  }

  setMuted(channelId: Snowflake, muted: boolean) {
    return this.patchNotificationSettings(channelId, { muted });
  }

  patchNotificationSettings(
    channelId: Snowflake,
    body: PatchChannelNotificationSettings,
  ) {
    return this.app.rest
      .patch<APIReadState, PatchChannelNotificationSettings>(
        `/channels/${channelId}/read-state`,
        body,
      )
      .then((state) => {
        const current = this.states.get(channelId);
        if (current) current.mergeFromServer(state);
        else this.states.set(channelId, new ReadState(this.app, state));
      });
  }

  clear() {
    this.states.clear();
  }
}
