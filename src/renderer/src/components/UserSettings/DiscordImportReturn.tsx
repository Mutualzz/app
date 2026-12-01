import { useSettings } from "@components/Settings/Settings.context";
import {
  DISCORD_IMPORT_GUILD_EVENT,
  DISCORD_IMPORT_PAGE,
  hasPendingDiscordImportGuild
} from "@renderer/utils/discordImportReturn";
import { useEffect } from "react";

export const DiscordImportReturn = () => {
  const { navigate } = useSettings();

  useEffect(() => {
    const showImport = () => {
      if (hasPendingDiscordImportGuild()) navigate(DISCORD_IMPORT_PAGE);
    };

    window.addEventListener(DISCORD_IMPORT_GUILD_EVENT, showImport);
    return () =>
      window.removeEventListener(DISCORD_IMPORT_GUILD_EVENT, showImport);
  }, [navigate]);

  return null;
};
