import { jxlAccept } from "@utils/jxl";
import { isSafetyFilterError } from "@utils/safetyFilter";
import { Button } from "@components/Button";
import { Paper } from "@components/Paper";
import { ProfileInspectorFieldLabel } from "@components/Profile/editor/ProfileInspectorField";
import {
  getApiErrorMessage,
  type ProfileDraftState
} from "@components/Profile/editor/utils/profileEditor.utils";
import {
  isSpaceSettingOverridden,
  resetSpaceSetting,
  SPACE_PROFILE_SETTINGS
} from "@components/Profile/editor/utils/spaceProfileDraft.utils";
import { useAppStore } from "@hooks/useStores";
import { CDNRoutes, ImageFormat, type Snowflake } from "@mutualzz/types";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import { SPACE_NICKNAME_MAX_LENGTH } from "@mutualzz/validators";
import { REST } from "@stores/REST.store";
import { observer } from "mobx-react-lite";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  userId: Snowflake;
  draft: ProfileDraftState;
  mainDraft: ProfileDraftState;
  canChangeNickname: boolean;
  nicknamePlaceholder: string;
  onDraftChange: (patch: Partial<ProfileDraftState>) => void;
}

export const ProfileSpaceFieldsPanel = observer(
  ({
    userId,
    draft,
    mainDraft,
    canChangeNickname,
    nicknamePlaceholder,
    onDraftChange
  }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const avatarInputRef = useRef<HTMLInputElement>(null);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    const customisedSettings = SPACE_PROFILE_SETTINGS.filter((setting) =>
      isSpaceSettingOverridden(draft, mainDraft, setting.id)
    );

    const avatarPreviewUrl = draft.avatar
      ? REST.makeCDNUrl(
          CDNRoutes.profileImage(userId, draft.avatar, ImageFormat.WebP, 128)
        )
      : null;

    const uploadAvatar = async (file: File) => {
      setUploadingAvatar(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        const result = await app.rest.postFormData<{ hash: string }>(
          "/@me/profile/assets",
          formData,
          { type: "image" }
        );
        if (!result?.hash) throw new Error();
        onDraftChange({ avatar: result.hash });
      } catch (error) {
        if (isSafetyFilterError(error)) return;
        toast.error(
          getApiErrorMessage(error, t("profile.spaceProfile.uploadFailed"))
        );
      } finally {
        setUploadingAvatar(false);
      }
    };

    return (
      <Paper
        variant="soft"
        borderRadius={10}
        p={1.5}
        direction="column"
        spacing={2}
      >
        <Typography level="body-xs" css={{ opacity: 0.65, lineHeight: 1.4 }}>
          {t("profile.spaceProfile.hint")}
        </Typography>

        <Stack direction="column" spacing={0.75}>
          <ProfileInspectorFieldLabel>
            {t("profile.spaceProfile.nickname")}
          </ProfileInspectorFieldLabel>
          <Input
            value={draft.nickname ?? ""}
            maxLength={SPACE_NICKNAME_MAX_LENGTH}
            disabled={!canChangeNickname}
            placeholder={nicknamePlaceholder}
            onChange={(event) =>
              onDraftChange({
                nickname: event.target.value.slice(0, SPACE_NICKNAME_MAX_LENGTH)
              })
            }
          />
          {!canChangeNickname && (
            <Typography level="body-xs" css={{ opacity: 0.55 }}>
              {t("profile.spaceProfile.nicknameNoPermission")}
            </Typography>
          )}
        </Stack>

        <Stack direction="column" spacing={0.75}>
          <ProfileInspectorFieldLabel>
            {t("profile.spaceProfile.avatar")}
          </ProfileInspectorFieldLabel>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            {avatarPreviewUrl && (
              <img
                src={avatarPreviewUrl}
                alt=""
                css={{
                  width: 56,
                  height: 56,
                  objectFit: "cover",
                  borderRadius: "50%",
                  flexShrink: 0
                }}
              />
            )}
            <Stack direction="row" spacing={1}>
              <Button
                size="sm"
                color="neutral"
                loading={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
              >
                {t("profile.spaceProfile.upload")}
              </Button>
              {draft.avatar && (
                <Button
                  size="sm"
                  color="neutral"
                  onClick={() => onDraftChange({ avatar: null })}
                >
                  {t("profile.spaceProfile.remove")}
                </Button>
              )}
            </Stack>
          </Stack>
          <Typography level="body-xs" css={{ opacity: 0.55 }}>
            {t("profile.spaceProfile.avatarHint")}
          </Typography>
          <input
            ref={avatarInputRef}
            type="file"
            accept={`image/*${jxlAccept()}`}
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (file) await uploadAvatar(file);
              event.target.value = "";
            }}
          />
        </Stack>

        {customisedSettings.length === 0 ? (
          <Typography level="body-xs" textColor="muted">
            {t("profile.spaceProfile.allMain")}
          </Typography>
        ) : (
          <Stack direction="column" spacing={0.25}>
            <ProfileInspectorFieldLabel>
              {t("profile.spaceProfile.customised")}
            </ProfileInspectorFieldLabel>
            {customisedSettings.map((setting) => (
              <Stack
                key={setting.id}
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={1}
                minHeight={30}
              >
                <Typography level="body-sm" fontWeight={500}>
                  {t(`profile.spaceProfile.settings.${setting.id}`)}
                </Typography>
                <Button
                  size="sm"
                  variant="plain"
                  color="neutral"
                  onClick={() =>
                    onDraftChange(resetSpaceSetting(mainDraft, setting.id))
                  }
                >
                  {t("profile.spaceProfile.resetSetting")}
                </Button>
              </Stack>
            ))}
          </Stack>
        )}
      </Paper>
    );
  }
);
