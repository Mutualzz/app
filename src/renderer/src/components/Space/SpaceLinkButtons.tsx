import { IconButton } from "@components/IconButton";
import { useOpenExternalLink } from "@components/Link";
import { ProfileLinkKindIcon } from "@components/Profile/shared/ProfileLinkKindIcon";
import { Tooltip } from "@components/Tooltip";
import type { APISpaceLink } from "@mutualzz/types";
import { Stack } from "@mutualzz/ui-web";
import { spaceLinkDisplays } from "./spaceLinks";

interface Props {
  links: APISpaceLink[];
}

export const SpaceLinkButtons = ({ links }: Props) => {
  const openLink = useOpenExternalLink();
  const displays = spaceLinkDisplays(links);
  if (displays.length === 0) return null;

  return (
    <Stack direction="row" flexWrap="wrap" spacing={0.5}>
      {displays.map((display) => (
        <Tooltip key={display.url} content={display.label}>
          <IconButton
            size="sm"
            variant="soft"
            color="neutral"
            aria-label={display.label}
            onClick={() => openLink(new URL(display.url))}
            css={{ borderRadius: 9999 }}
          >
            <ProfileLinkKindIcon kind={display.kind} size={16} />
          </IconButton>
        </Tooltip>
      ))}
    </Stack>
  );
};
