import { jxlAccept } from "@utils/jxl";
import { isSafetyFilterError } from "@utils/safetyFilter";
import { AvatarDraw } from "@components/Avatar/AvatarEditor/AvatarDraw";
import { Avatars } from "@components/Avatar/AvatarEditor/Avatars";
import { AvatarUpload } from "@components/Avatar/AvatarEditor/AvatarUpload";
import { Button } from "@components/Button";
import { InputWithLabel } from "@components/InputWithLabel";
import { ProfileMarkdownField } from "@components/Profile/editor/ProfileMarkdownField";
import { type MarkdownInputHandle } from "@components/Markdown/MarkdownInput/MarkdownInput";
import {
  createDraftFromProfile,
  getApiErrorMessage,
  prepareBlocksForSave
} from "@components/Profile/editor/utils/profileEditor.utils";
import {
  type ProfilePopoutEditPart,
  UserProfilePopout
} from "@components/Profile/popout/UserProfilePopout";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { Stack, Typography } from "@mutualzz/ui-web";
import type { AccountStore } from "@stores/Account.store";
import type { UserProfile } from "@stores/objects/UserProfile";
import { useMutation, useQuery } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { OnboardingStepLayout } from "../OnboardingStepLayout";

const DISPLAY_NAME_MAX_LENGTH = 32;
const PRONOUNS_MAX_LENGTH = 32;
const BIO_MAX_LENGTH = 512;

interface ProfileStepFormProps {
  account: AccountStore;
  profile: UserProfile;
}

const ProfileStepForm = observer(
  ({ account, profile }: ProfileStepFormProps) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { openModal } = useModal();
    const bannerInputRef = useRef<HTMLInputElement>(null);
    const displayNameRef = useRef<HTMLInputElement>(null);
    const pronounsRef = useRef<HTMLInputElement>(null);
    const bioRef = useRef<MarkdownInputHandle>(null);
    const [draft, setDraft] = useState(() => createDraftFromProfile(profile));
    const [displayName, setDisplayName] = useState(account.globalName ?? "");
    const [error, setError] = useState<string | null>(null);

    const { mutate: uploadBanner, isPending: isUploadingBanner } = useMutation({
      mutationFn: (file: File) => {
        const formData = new FormData();
        formData.append("file", file);
        return app.rest.postFormData<{ hash: string }>(
          "/@me/profile/assets",
          formData,
          { type: "banner" }
        );
      },
      onSuccess: (asset) => {
        setError(null);
        setDraft((previous) => ({ ...previous, banner: asset.hash }));
      },
      onError: (uploadError) =>
        !isSafetyFilterError(uploadError) &&
        setError(
          getApiErrorMessage(
            uploadError,
            t("profile.editor.failedUploadBanner")
          )
        )
    });

    const editPart = (part: ProfilePopoutEditPart) => {
      if (part === "banner") {
        if (!isUploadingBanner) bannerInputRef.current?.click();
      } else if (part === "avatar") {
        openModal("avatar-upload", <AvatarUpload />);
      } else if (part === "name") {
        displayNameRef.current?.focus();
      } else if (part === "pronouns") {
        pronounsRef.current?.focus();
      } else {
        bioRef.current?.focus({ at: "end" });
      }
    };

    const save = async () => {
      setError(null);

      try {
        const trimmedName = displayName.trim();
        if (trimmedName && trimmedName !== account.globalName)
          await app.rest.patch("@me", { globalName: trimmedName });

        const savedProfile = await app.profiles.save({
          bio: draft.bio.trim() || null,
          pronouns: draft.pronouns.trim() || null,
          banner: draft.banner,
          backgroundColor: draft.backgroundColor,
          backgroundImage: draft.backgroundImage,
          backgroundImageFit: draft.backgroundImageFit,
          pageFontFamily: draft.pageFontFamily,
          theme: draft.theme,
          displayNameStyle: draft.displayNameStyle,
          badgeSettings: draft.badgeSettings,
          blocks: prepareBlocksForSave(draft.blocks),
          mobileLayout: draft.mobileLayout ?? []
        });
        return !!savedProfile;
      } catch (saveError) {
        if (isSafetyFilterError(saveError)) return false;
        setError(
          getApiErrorMessage(saveError, t("profile.editor.failedSaveProfile"))
        );
        return false;
      }
    };

    return (
      <OnboardingStepLayout
        title={t("onboarding.steps.profile.title")}
        canSave={!isUploadingBanner}
        onSave={save}
      >
        <Stack direction="row" flexWrap="wrap" spacing={8}>
          <Stack direction="column" spacing={4} css={{ flex: "1 1 320px" }}>
            <Stack direction="column" spacing={1}>
              <Typography fontWeight={500} level="body-sm">
                {t("onboarding.steps.profile.avatar")}
              </Typography>
              <Stack direction="row" flexWrap="wrap" spacing={2}>
                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  onClick={() => openModal("avatar-upload", <AvatarUpload />)}
                >
                  {t("profile.methodUpload")}
                </Button>
                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  onClick={() => openModal("avatar-draw", <AvatarDraw />)}
                >
                  {t("profile.methodDraw")}
                </Button>
                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  onClick={() => openModal("avatars", <Avatars />)}
                >
                  {t("profile.methodAvatars")}
                </Button>
              </Stack>
            </Stack>

            <Stack direction="column" spacing={1}>
              <Typography fontWeight={500} level="body-sm">
                {t("profile.editor.banner")}
              </Typography>
              <Stack direction="row" spacing={2}>
                <Button
                  size="sm"
                  color="neutral"
                  variant="soft"
                  loading={isUploadingBanner}
                  onClick={() => bannerInputRef.current?.click()}
                >
                  {t("profile.methodUpload")}
                </Button>
                {draft.banner && (
                  <Button
                    size="sm"
                    color="neutral"
                    variant="plain"
                    disabled={isUploadingBanner}
                    onClick={() =>
                      setDraft((previous) => ({ ...previous, banner: null }))
                    }
                  >
                    {t("profile.remove")}
                  </Button>
                )}
              </Stack>
              <input
                ref={bannerInputRef}
                type="file"
                accept={`image/*${jxlAccept()}`}
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadBanner(file);
                  event.target.value = "";
                }}
              />
            </Stack>

            <InputWithLabel
              ref={displayNameRef}
              name="displayName"
              type="text"
              label={t("account.displayName")}
              placeholder={account.username}
              value={displayName}
              onChange={(event) =>
                setDisplayName(
                  event.target.value.slice(0, DISPLAY_NAME_MAX_LENGTH)
                )
              }
            />
            <InputWithLabel
              ref={pronounsRef}
              name="pronouns"
              type="text"
              label={t("profile.editor.pronouns")}
              placeholder={t("profile.editor.pronounsPlaceholder")}
              value={draft.pronouns}
              onChange={(event) => {
                const pronouns = event.target.value.slice(
                  0,
                  PRONOUNS_MAX_LENGTH
                );
                setDraft((previous) => ({ ...previous, pronouns }));
              }}
            />
            <Stack direction="column" spacing={1}>
              <Typography fontWeight={500} level="body-sm">
                {t("profile.editor.bio")}
              </Typography>
              <ProfileMarkdownField
                ref={bioRef}
                value={draft.bio}
                maxLength={BIO_MAX_LENGTH}
                minHeight={22}
                placeholder={t("profile.editor.bioPlaceholder")}
                onChange={(bio) =>
                  setDraft((previous) => ({ ...previous, bio }))
                }
              />
            </Stack>
            {error && (
              <Typography color="danger" variant="plain" level="body-sm">
                {error}
              </Typography>
            )}
          </Stack>

          <UserProfilePopout
            user={account}
            preview={{ ...draft, nickname: displayName || account.username }}
            onEditPart={editPart}
          />
        </Stack>
      </OnboardingStepLayout>
    );
  }
);

export const ProfileStep = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const account = app.account;

  const { data: profile, isError } = useQuery({
    queryKey: ["onboarding-profile", account?.id],
    enabled: !!account,
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const loadedProfile = await app.profiles.resolve(account!.id, true);
      if (!loadedProfile) throw new Error("Profile failed to load");
      return loadedProfile;
    }
  });

  if (account && profile)
    return <ProfileStepForm account={account} profile={profile} />;

  return (
    <OnboardingStepLayout
      title={t("onboarding.steps.profile.title")}
      description={
        isError ? t("onboarding.steps.profile.loadFailed") : undefined
      }
      canSave={false}
    />
  );
});
