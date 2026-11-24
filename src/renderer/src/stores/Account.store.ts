import { Logger } from "@mutualzz/logger";
import type { APIBadgeSettings, Snowflake } from "@mutualzz/types";
import {
  type APIPrivateUser,
  type AvatarFormat,
  CDNRoutes,
  ImageFormat,
  type Sizes
} from "@mutualzz/types";
import { makeAutoObservable } from "mobx";
import { REST } from "./REST.store";
import type { AppStore } from "@stores/App.store";
import { BitField, userFlags, type UserFlags } from "@mutualzz/bitfield";

export class AccountStore {
  id: Snowflake;
  username: string;
  defaultAvatar: {
    type: number;
    color?: string | null;
  };
  previousAvatars: string[] = [];
  avatar?: string | null = null;
  globalName?: string | null = null;
  pronouns?: string | null = null;
  email?: string | null = null;
  accentColor: string;
  createdAt: Date;
  updatedAt: Date;
  flags: BitField<UserFlags>;
  discordId?: string | null = null;
  badgeSettings?: APIBadgeSettings | null = null;

  raw: APIPrivateUser;

  private readonly logger = new Logger({
    tag: "AccountStore"
  });

  constructor(
    private readonly app: AppStore,
    user: APIPrivateUser
  ) {
    this.id = user.id;
    this.username = user.username;
    this.defaultAvatar = user.defaultAvatar;
    this.avatar = user.avatar ?? null;
    this.accentColor = user.accentColor;
    this.previousAvatars = user.previousAvatars ?? [];
    this.globalName = user.globalName ?? null;
    this.pronouns = user.pronouns ?? null;
    this.email = user.email ?? null;
    this.createdAt = new Date(user.createdAt);
    this.updatedAt = new Date(user.updatedAt);
    this.flags = BitField.fromString(userFlags, user.flags.toString());
    this.discordId = user.discordId ?? null;
    this.badgeSettings = user.badgeSettings ?? null;

    this.raw = user;

    makeAutoObservable(this, {}, { autoBind: true });
  }

  get avatarUrl() {
    return this.constructAvatarUrl(true);
  }

  get displayName() {
    return this.globalName || this.username;
  }

  get isFounder() {
    return this.flags.has("Founder");
  }

  get isDeveloper() {
    return this.flags.has("Developer") || this.isFounder;
  }

  get isStaff() {
    return this.flags.has("Staff") || this.isFounder;
  }

  get presence() {
    return this.app.presence.get(this.id);
  }

  get previousAvatarUrls(): Map<string, string> {
    const map = new Map<string, string>();
    for (const avatar of this.previousAvatars) {
      const url = REST.makeCDNUrl(
        avatar.startsWith("a_")
          ? CDNRoutes.userAvatar(this.id, avatar, ImageFormat.GIF)
          : CDNRoutes.userAvatar(this.id, avatar, ImageFormat.PNG)
      );
      map.set(avatar, url);
    }
    return map;
  }

  get defaultAvatarUrl() {
    return REST.makeCDNUrl(
      CDNRoutes.defaultUserAvatar(this.defaultAvatar.type)
    );
  }

  constructAvatarUrl(
    animated = false,
    version: "dark" | "light" = "light",
    size: Sizes = 128,
    format: AvatarFormat = ImageFormat.WebP,
    hash?: string
  ) {
    if (!this.avatar)
      return REST.makeCDNUrl(
        CDNRoutes.defaultUserAvatar(
          this.defaultAvatar.type,
          version,
          size,
          format
        )
      );

    return REST.makeCDNUrl(
      CDNRoutes.userAvatar(this.id, hash ?? this.avatar, format, size, animated)
    );
  }

  removePreviousAvatar(avatar: string) {
    if (!this.previousAvatars.includes(avatar)) {
      this.logger.warn(`Avatar ${avatar} not found in previous avatars.`);
      return;
    }

    this.previousAvatars = this.previousAvatars.filter((a) => a !== avatar);
  }
}
