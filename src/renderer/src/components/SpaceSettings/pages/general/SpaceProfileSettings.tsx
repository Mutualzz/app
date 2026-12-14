import { isSafetyFilterError } from "@utils/safetyFilter";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { useAppStore } from "@hooks/useStores";
import type {
  APISpace,
  APISpaceLink,
  APISpaceTrait,
  HttpException
} from "@mutualzz/types";
import {
  Button,
  Divider,
  InputColor,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import { SpaceProfilePreview } from "@components/Space/SpaceProfilePreview";
import {
  EMPTY_IMAGE_DRAFT,
  isImageDraftDirty,
  type SpaceImageDraft,
  SpaceImageField,
  useImageDraftPreview
} from "./profile/SpaceImageField";
import { SpaceProfileField } from "./profile/SpaceProfileField";
import {
  duplicateTraitTexts,
  SpaceTraitsField
} from "./profile/SpaceTraitsField";
import { SpaceGamesField } from "./profile/SpaceGamesField";
import { SpaceLinksField } from "./profile/SpaceLinksField";
import type { Space } from "@stores/objects/Space";
import type { Hex } from "@mutualzz/ui-core";
import { useMutation } from "@tanstack/react-query";
import { observer } from "mobx-react-lite";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  space: Space;
}

export const SpaceProfileSettings = observer(({ space }: Props) => {
  const { t } = useTranslation("space");
  const app = useAppStore();
  const { theme } = useTheme();

  const [bannerDraft, setBannerDraft] =
    useState<SpaceImageDraft>(EMPTY_IMAGE_DRAFT);
  const [inviteBackgroundDraft, setInviteBackgroundDraft] =
    useState<SpaceImageDraft>(EMPTY_IMAGE_DRAFT);
  const [bannerColor, setBannerColor] = useState(space.bannerColor);
  const [traits, setTraits] = useState<APISpaceTrait[]>(space.traits);
  const [gameIds, setGameIds] = useState<string[]>(space.gameIds);
  const [links, setLinks] = useState<APISpaceLink[]>(space.links);
  const [showLinks, setShowLinks] = useState(space.showLinks);

  const [error, setError] = useState<string | null>(null);

  const bannerPreviewUrl = useImageDraftPreview(space.bannerUrl, bannerDraft);

  const cleanedLinks = links
    .map((link) => ({ url: link.url.trim() }))
    .filter((link) => link.url !== "");

  const cleanedTraits = traits
    .map((trait) => ({ ...trait, text: trait.text.trim() }))
    .filter((trait) => trait.text !== "");
  const hasDuplicateTraits = duplicateTraitTexts(cleanedTraits).size > 0;

  const traitsChanged =
    JSON.stringify(cleanedTraits) !== JSON.stringify(space.traits);
  const gamesChanged =
    JSON.stringify(gameIds) !== JSON.stringify(space.gameIds);
  const linksChanged =
    JSON.stringify(cleanedLinks) !== JSON.stringify(space.links);

  const hasChanges =
    isImageDraftDirty(bannerDraft) ||
    isImageDraftDirty(inviteBackgroundDraft) ||
    bannerColor !== space.bannerColor ||
    traitsChanged ||
    gamesChanged ||
    linksChanged ||
    showLinks !== space.showLinks;

  const appendImageDraft = (
    formData: FormData,
    field: "banner" | "inviteBackground",
    draft: SpaceImageDraft
  ) => {
    if (draft.remove) formData.append(field, "");
    else if (draft.file) formData.append(field, draft.file);
  };

  const resetProfileFields = (source: Space | APISpace) => {
    setBannerDraft(EMPTY_IMAGE_DRAFT);
    setInviteBackgroundDraft(EMPTY_IMAGE_DRAFT);
    setBannerColor(source.bannerColor ?? null);
    setTraits(source.traits ?? []);
    setGameIds(source.gameIds ?? []);
    setLinks(source.links ?? []);
    setShowLinks(source.showLinks ?? true);
  };

  const { mutate: saveProfile, isPending: saving } = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      appendImageDraft(formData, "banner", bannerDraft);
      appendImageDraft(formData, "inviteBackground", inviteBackgroundDraft);
      if (bannerColor !== space.bannerColor)
        formData.append("bannerColor", bannerColor ?? "");
      if (traitsChanged)
        formData.append("traits", JSON.stringify(cleanedTraits));
      if (gamesChanged) formData.append("gameIds", JSON.stringify(gameIds));
      if (linksChanged) formData.append("links", JSON.stringify(cleanedLinks));
      if (showLinks !== space.showLinks)
        formData.append("showLinks", String(showLinks));

      return app.rest.patchFormData<APISpace>(`/spaces/${space.id}`, formData);
    },
    onSuccess: (updated) => {
      space.update(updated);
      resetProfileFields(updated);
      setError(null);
      toast.success(t("profile.updatedSuccess"));
    },
    onError: (err: HttpException) => {
      if (isSafetyFilterError(err)) return;
      const msg =
        err.errors?.[0].message ?? err.message ?? t("profile.genericError");
      setError(msg);
      toast.error(msg);
    }
  });

  const resetProfile = () => {
    resetProfileFields(space);
    setError(null);
  };

  useSettingsDraft({
    dirty: hasChanges,
    saving,
    canSave: !hasDuplicateTraits,
    onSave: saveProfile,
    onReset: resetProfile
  });

  const sections = [
    <SpaceProfileField
      key="banner"
      label={t("profile.banner")}
      description={t("profile.bannerHint")}
    >
      <SpaceImageField
        currentUrl={space.bannerUrl}
        draft={bannerDraft}
        onChange={setBannerDraft}
        disabled={saving}
        width="100%"
        height={140}
        fallbackColor={bannerColor}
      />
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <InputColor
          size="sm"
          value={(bannerColor ?? theme.colors.primary) as Hex}
          onChangeResult={(color) => {
            if (/^#[0-9a-fA-F]{6}$/.test(color.hex))
              setBannerColor(color.hex.toLowerCase());
          }}
          aria-label={t("profile.bannerColor")}
          disabled={saving}
          css={{ width: 180 }}
        />
        {bannerColor && (
          <Button
            size="sm"
            variant="plain"
            color="neutral"
            onClick={() => setBannerColor(null)}
            disabled={saving}
          >
            {t("profile.resetColor")}
          </Button>
        )}
        <Typography level="body-xs" textColor="muted">
          {t("profile.bannerColorHint")}
        </Typography>
      </Stack>
    </SpaceProfileField>,

    <SpaceTraitsField
      key="traits"
      space={space}
      traits={traits}
      onChange={setTraits}
      disabled={saving}
    />,

    <SpaceGamesField
      key="games"
      gameIds={gameIds}
      onChange={setGameIds}
      disabled={saving}
    />,

    <SpaceLinksField
      key="links"
      links={links}
      onChange={setLinks}
      showLinks={showLinks}
      onShowLinksChange={setShowLinks}
      disabled={saving}
    />,

    <SpaceProfileField
      key="inviteBackground"
      label={t("profile.inviteBackground")}
      description={t("profile.inviteBackgroundHint")}
    >
      <SpaceImageField
        currentUrl={space.inviteBackgroundUrl}
        draft={inviteBackgroundDraft}
        onChange={setInviteBackgroundDraft}
        disabled={saving}
        width={320}
        height={180}
      />
    </SpaceProfileField>
  ];

  return (
    <Stack direction="row" alignItems="flex-start" flexWrap="wrap" spacing={6}>
      <Stack direction="column" spacing={4} flex={1} minWidth={360}>
        {error && (
          <Typography variant="plain" color="danger" level="body-sm">
            {error}
          </Typography>
        )}
        {sections.map((section, index) => (
          <Fragment key={section.key}>
            {index > 0 && <Divider lineColor="muted" css={{ opacity: 0.25 }} />}
            {section}
          </Fragment>
        ))}
      </Stack>

      <Stack
        direction="column"
        spacing={1.5}
        flexShrink={0}
        css={{ position: "sticky", top: 0 }}
      >
        <Typography
          level="body-xs"
          fontWeight="bold"
          textColor="muted"
          textTransform="uppercase"
        >
          {t("profile.preview")}
        </Typography>
        <SpaceProfilePreview
          space={space}
          name={space.name}
          bannerUrl={bannerPreviewUrl}
          bannerColor={bannerColor}
          traits={cleanedTraits}
          gameIds={gameIds}
          links={showLinks ? cleanedLinks : []}
        />
      </Stack>
    </Stack>
  );
});
