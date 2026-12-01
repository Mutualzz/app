const PENDING_GUILD_KEY = "discord-import-guild";
const STARTED_STATE_KEY = "discord-import-state";
export const DISCORD_IMPORT_PAGE = "discord-import";
export const DISCORD_IMPORT_GUILD_EVENT = "discord-import-guild";

export function rememberDiscordImportStart(state: string) {
  sessionStorage.setItem(STARTED_STATE_KEY, state);
}

export function takeDiscordImportStart(state: string) {
  const isImport = sessionStorage.getItem(STARTED_STATE_KEY) === state;
  if (isImport) sessionStorage.removeItem(STARTED_STATE_KEY);
  return isImport;
}

export function returnToDiscordImport(guildId?: string) {
  if (guildId) sessionStorage.setItem(PENDING_GUILD_KEY, guildId);
  sessionStorage.setItem("settings-return", DISCORD_IMPORT_PAGE);
  window.dispatchEvent(new Event("settings-return"));
  if (guildId) window.dispatchEvent(new Event(DISCORD_IMPORT_GUILD_EVENT));
}

export function hasPendingDiscordImportGuild() {
  return sessionStorage.getItem(PENDING_GUILD_KEY) !== null;
}

export function takePendingDiscordImportGuild() {
  const guildId = sessionStorage.getItem(PENDING_GUILD_KEY);
  if (guildId) sessionStorage.removeItem(PENDING_GUILD_KEY);
  return guildId;
}
