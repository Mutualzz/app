import { type APIApplication, CDNRoutes } from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import { GameControllerIcon } from "@phosphor-icons/react";
import { REST } from "@stores/REST.store";

interface Props {
  application: APIApplication;
  size?: number;
}

export const ApplicationIcon = ({ application, size = 64 }: Props) => {
  if (!application.icon)
    return (
      <Stack
        width={size}
        height={size}
        flexShrink={0}
        borderRadius={12}
        alignItems="center"
        justifyContent="center"
        css={{ opacity: 0.5 }}
      >
        <GameControllerIcon size={size / 2} weight="fill" />
      </Stack>
    );

  return (
    <img
      alt={application.name}
      src={REST.makeCDNUrl(
        CDNRoutes.applicationIcon(application.id, application.icon)
      )}
      css={{
        width: size,
        height: size,
        borderRadius: 12,
        objectFit: "cover",
        flexShrink: 0
      }}
    />
  );
};
