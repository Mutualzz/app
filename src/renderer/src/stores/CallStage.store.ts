import { canFocusTile } from "@components/Call/stage/callStageActions";
import {
  type CallTileData,
  getCallTiles,
  isInCall,
  isShowingVideo
} from "@components/Call/stage/callTiles";
import type { AppStore } from "@stores/App.store";
import { makeAutoObservable, reaction } from "mobx";

export class CallStageStore {
  private focusedChannelId: string | null = null;
  private focusedKey: string | null = null;
  private openChannelId: string | null = null;
  private playerHidden = false;

  constructor(private readonly app: AppStore) {
    makeAutoObservable(this, {}, { autoBind: true });

    reaction(
      () => this.focusedKey !== null && !this.focusedTile,
      (focusLost) => {
        if (focusLost) this.clearFocus();
      }
    );
  }

  get channel() {
    const channelId = this.app.voice.currentChannelId;
    return channelId ? this.app.channels.get(channelId) : undefined;
  }

  private get focusedTile() {
    const { channel } = this;
    if (!channel || channel.id !== this.focusedChannelId) return undefined;
    if (!isInCall(this.app, channel)) return undefined;

    return getCallTiles(this.app, channel).find(
      (tile) => tile.key === this.focusedKey && canFocusTile(tile)
    );
  }

  get playerTile() {
    const tile = this.focusedTile;
    if (!tile || this.playerHidden) return undefined;
    if (this.openChannelId === this.focusedChannelId) return undefined;
    if (tile.userId === this.app.account?.id) return undefined;

    return isShowingVideo(this.app, tile) ? tile : undefined;
  }

  getFocusedTile(channelId: string) {
    return this.focusedChannelId === channelId ? this.focusedTile : undefined;
  }

  focus(channelId: string, tile: CallTileData) {
    this.focusedChannelId = channelId;
    this.focusedKey = tile.key;
    this.playerHidden = false;
  }

  clearFocus() {
    this.focusedChannelId = null;
    this.focusedKey = null;
  }

  hidePlayer() {
    this.playerHidden = true;
  }

  openPage(channelId: string) {
    this.openChannelId = channelId;
    this.playerHidden = false;
  }

  closePage(channelId: string) {
    if (this.openChannelId === channelId) this.openChannelId = null;
  }
}
