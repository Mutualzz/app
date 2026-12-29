import { useMenu } from "@contexts/ContextMenu.context";
import type { Snowflake } from "@mutualzz/types";
import { useNavigate } from "@tanstack/react-router";
import { useBotInstall } from "./useBotInstall";

export const useAddBot = (botId: Snowflake, enabled: boolean) => {
  const navigate = useNavigate();
  const { clearMenu } = useMenu();
  const { isSuccess } = useBotInstall(botId, { enabled });

  const openAddPage = () => {
    clearMenu();
    void navigate({ to: "/oauth2/authorize", search: { client_id: botId } });
  };

  return { canAddBot: enabled && isSuccess, openAddPage };
};
