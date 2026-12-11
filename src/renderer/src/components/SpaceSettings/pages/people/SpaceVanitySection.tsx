import { ChannelName } from "@components/Channel/ChannelName";
import { IconButton } from "@components/IconButton";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { Tooltip } from "@components/Tooltip";
import { useAppStore } from "@hooks/useStores";
import { canSpaceUseVanity } from "@mutualzz/bitfield";
import type { APISpace, HttpException } from "@mutualzz/types";
import {
  Button,
  Input,
  Option,
  Select,
  Stack,
  Typography
} from "@mutualzz/ui-web";
import { ClipboardIcon } from "@phosphor-icons/react";
import { Invite } from "@stores/objects/Invite";
import type { Space } from "@stores/objects/Space";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isElectron } from "@utils/index";
import { observer } from "mobx-react-lite";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { spaceVanityQueryKey, useSpaceVanity } from "./useSpaceVanity";

interface Props {
  space: Space;
}

const AUTOMATIC = "automatic";

export const SpaceVanitySection = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const queryClient = useQueryClient();
  const { data: vanityInfo } = useSpaceVanity(space);
  const [code, setCode] = useState(space.vanityCode ?? "");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copiedTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setCode(space.vanityCode ?? "");
    setError(null);
  }, [space.vanityCode]);

  useEffect(
    () => () => {
      if (copiedTimeoutRef.current)
        window.clearTimeout(copiedTimeoutRef.current);
    },
    []
  );

  const normalizedCode = code.trim().toLowerCase();

  const { mutate: saveCode, isPending: saving } = useMutation({
    mutationKey: ["space-vanity", space.id],
    mutationFn: (vanityCode: string) => {
      const formData = new FormData();
      formData.append("vanityCode", vanityCode);
      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      setError(null);
      toast.success(t("vanity.updated"));
      queryClient.invalidateQueries({
        queryKey: spaceVanityQueryKey(space.id)
      });
    },
    onError: (exception: HttpException) => {
      setError(
        exception.errors?.[0]?.message ??
          exception.message ??
          t("profile.genericError")
      );
    }
  });

  const { mutate: saveChannel } = useMutation({
    mutationKey: ["space-vanity-channel", space.id],
    mutationFn: (vanityChannelId: string) => {
      const formData = new FormData();
      formData.append("vanityChannelId", vanityChannelId);
      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      toast.success(t("vanity.updated"));
    },
    onError: (exception: HttpException) =>
      toast.error(exception.message || t("profile.genericError"))
  });

  const copyLink = async () => {
    if (!space.vanityCode) return;
    const url = Invite.constructUrl(space.vanityCode);

    if (isElectron) await window.api.clipboard.write(url);
    else await navigator.clipboard.writeText(url);

    setCopied(true);
    if (copiedTimeoutRef.current) window.clearTimeout(copiedTimeoutRef.current);
    copiedTimeoutRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const active = canSpaceUseVanity(space.flags.toBigInt());
  const textChannels = space.channels.filter(
    (channel) => channel.isTextChannel
  );

  const dirty = active && normalizedCode !== (space.vanityCode ?? "");
  const canSave = normalizedCode !== "";

  useSettingsDraft({
    dirty,
    saving,
    canSave,
    onSave: () => saveCode(normalizedCode),
    onReset: () => {
      setCode(space.vanityCode ?? "");
      setError(null);
    }
  });

  return (
    <SettingsCard
      title={t("vanity.title")}
      description={active ? t("vanity.description") : t("vanity.inactive")}
    >
      <Stack direction="row" alignItems="center" spacing={2}>
        <Stack flex={1} minWidth={0}>
          <Input
            type="text"
            fullWidth
            value={code}
            maxLength={32}
            disabled={saving || !active}
            aria-label={t("vanity.title")}
            startDecorator={
              <Typography level="body-sm" textColor="muted" whiteSpace="nowrap">
                /invite/
              </Typography>
            }
            onChange={(event) => {
              setError(null);
              setCode(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && dirty && canSave && !saving)
                saveCode(normalizedCode);
            }}
          />
        </Stack>
        {active && space.vanityCode && (
          <Tooltip
            content={
              copied
                ? t("invites.copiedToClipboard")
                : t("invites.copyInviteUrl")
            }
          >
            <IconButton
              variant="plain"
              size="sm"
              aria-label={t("invites.copyInviteUrl")}
              onClick={copyLink}
            >
              <ClipboardIcon weight="fill" />
            </IconButton>
          </Tooltip>
        )}
        {space.vanityCode && (
          <Button
            color="danger"
            variant="soft"
            disabled={saving}
            onClick={() => saveCode("")}
          >
            {t("vanity.remove")}
          </Button>
        )}
      </Stack>
      {error && (
        <Typography variant="plain" color="danger" level="body-sm">
          {error}
        </Typography>
      )}
      {active && space.vanityCode && (
        <Stack direction="column" spacing={1}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={2}
          >
            <Stack direction="column" spacing={0.25}>
              <Typography level="body-sm">
                {t("vanity.landingChannel")}
              </Typography>
              <Typography level="body-xs" textColor="muted">
                {t("vanity.landingHint")}
              </Typography>
            </Stack>
            <Stack minWidth={200}>
              <Select
                color="neutral"
                value={space.vanityChannelId ?? AUTOMATIC}
                onValueChange={(value) =>
                  saveChannel(value === AUTOMATIC ? "" : String(value))
                }
              >
                <Option value={AUTOMATIC}>
                  {t("vanity.landingAutomatic")}
                </Option>
                {textChannels.map((channel) => (
                  <Option key={channel.id} value={channel.id}>
                    <ChannelName
                      prefix="#"
                      name={channel.name}
                      spaceId={channel.spaceId}
                    />
                  </Option>
                ))}
              </Select>
            </Stack>
          </Stack>
          {vanityInfo && (
            <Typography level="body-xs" textColor="muted">
              {t("vanity.joins", { total: vanityInfo.uses.toLocaleString() })}
            </Typography>
          )}
        </Stack>
      )}
    </SettingsCard>
  );
});
