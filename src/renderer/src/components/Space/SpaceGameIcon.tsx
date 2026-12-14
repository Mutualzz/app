import { Stack, useTheme } from "@mutualzz/ui-web";
import { GameControllerIcon } from "@phosphor-icons/react";
import { resolveCatalogIconUrl } from "@renderer/presence/gameIcon";
import { useState } from "react";

interface Props {
  gameId: string;
  size?: number;
}

export const SpaceGameIcon = ({ gameId, size = 32 }: Props) => {
  const { theme } = useTheme();
  const [failed, setFailed] = useState(false);

  return (
    <Stack
      width={size}
      height={size}
      borderRadius={6}
      overflow="hidden"
      alignItems="center"
      justifyContent="center"
      flexShrink={0}
      css={{ backgroundColor: theme.colors.surface }}
    >
      {failed ? (
        <GameControllerIcon size={size * 0.6} weight="fill" />
      ) : (
        <img
          src={resolveCatalogIconUrl(gameId, size * 2)}
          alt=""
          draggable={false}
          onError={() => setFailed(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
    </Stack>
  );
};
