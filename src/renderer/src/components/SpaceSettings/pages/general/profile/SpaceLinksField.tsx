import { IconButton } from "@components/IconButton";
import { ProfileLinkKindIcon } from "@components/Profile/shared/ProfileLinkKindIcon";
import { spaceLinkDisplay } from "@components/Space/spaceLinks";
import { SpaceProfileField } from "./SpaceProfileField";
import { Tooltip } from "@components/Tooltip";
import type { APISpaceLink } from "@mutualzz/types";
import { Button, Input, Stack, Switch, Typography } from "@mutualzz/ui-web";
import { SPACE_LINK_LIMIT } from "@mutualzz/validators";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";

interface Props {
  links: APISpaceLink[];
  onChange: (links: APISpaceLink[]) => void;
  showLinks: boolean;
  onShowLinksChange: (showLinks: boolean) => void;
  disabled?: boolean;
}

export const SpaceLinksField = ({
  links,
  onChange,
  showLinks,
  onShowLinksChange,
  disabled
}: Props) => {
  const { t } = useTranslation("space");

  const updateLink = (index: number, url: string) => {
    const next = [...links];
    next[index] = { url };
    onChange(next);
  };

  return (
    <SpaceProfileField
      label={t("profile.links")}
      description={t("profile.linksHint")}
      count={{ value: links.length, max: SPACE_LINK_LIMIT }}
      headerAction={
        <Tooltip content={t("profile.showLinksHint")}>
          <Switch
            checked={showLinks}
            disabled={disabled}
            aria-label={t("profile.showLinks")}
            onChange={(event) => onShowLinksChange(event.target.checked)}
          />
        </Tooltip>
      }
    >
      {links.map((link, index) => {
        const trimmedUrl = link.url.trim();
        const detected = spaceLinkDisplay(trimmedUrl);

        return (
          <Stack key={index} direction="column" spacing={0.5}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Input
                value={link.url}
                onChange={(event) => updateLink(index, event.target.value)}
                placeholder="https://"
                disabled={disabled}
                css={{ flex: 1 }}
              />
              <Tooltip content={t("profile.removeLink")}>
                <IconButton
                  size="sm"
                  variant="soft"
                  color="danger"
                  aria-label={t("profile.removeLink")}
                  onClick={() => onChange(links.filter((_, i) => i !== index))}
                  disabled={disabled}
                >
                  <TrashIcon weight="fill" />
                </IconButton>
              </Tooltip>
            </Stack>
            {trimmedUrl && !detected && (
              <Typography level="body-xs" color="danger" variant="plain">
                {t("profile.httpsOnly")}
              </Typography>
            )}
            {detected && (
              <Stack direction="row" alignItems="center" spacing={0.75}>
                <ProfileLinkKindIcon kind={detected.kind} size={14} />
                <Typography level="body-xs" textColor="muted">
                  {detected.label}
                </Typography>
              </Stack>
            )}
          </Stack>
        );
      })}

      <Stack direction="row" alignItems="center" spacing={1.5}>
        <Button
          size="sm"
          color="neutral"
          startDecorator={<PlusIcon weight="bold" />}
          onClick={() => onChange([...links, { url: "" }])}
          disabled={disabled || links.length >= SPACE_LINK_LIMIT}
        >
          {t("profile.addLink")}
        </Button>
      </Stack>
    </SpaceProfileField>
  );
};
