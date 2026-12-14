import { isSafetyFilterError } from "@utils/safetyFilter";
import { Button } from "@components/Button";
import { IconButton } from "@components/IconButton";
import { ReportContentModal } from "@components/Modals/ReportContentModal";
import { useThemeLibraryActions } from "@components/ThemeLibrary/useThemeLibrary";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APITheme } from "@mutualzz/types";
import { useTheme } from "@mutualzz/ui-web";
import { FlagIcon } from "@phosphor-icons/react";
import { Theme } from "@stores/objects/Theme";
import { applyAdaptiveThemeValues } from "@utils/adaptation";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

interface Props {
  ownedByUser: boolean;
}

export const ThemeCreatorLibraryActions = observer(({ ownedByUser }: Props) => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { openModal } = useModal();
  const { changeTheme } = useTheme();
  const creator = app.themeCreator;
  const { values, spaceId, loadedType, isDirty } = creator;
  const actions = useThemeLibraryActions();
  const [pending, setPending] = useState<string | null>(null);

  const storedTheme = values.id ? app.themes.themes.get(values.id) : undefined;
  const space = spaceId ? app.spaces.get(spaceId) : undefined;

  const run = async (key: string, task: () => Promise<void>) => {
    setPending(key);
    try {
      await task();
    } catch (error) {
      if (isSafetyFilterError(error)) return;
      toast.error(
        error instanceof Error
          ? error.message
          : t("themeCreator.library.actionFailed")
      );
    } finally {
      setPending(null);
    }
  };

  if (ownedByUser && values.id && storedTheme) {
    const isPublic = storedTheme.isPublic;
    return (
      <Button
        size="sm"
        color="neutral"
        loading={pending === "visibility"}
        disabled={isDirty || storedTheme.isRemoved}
        onClick={() =>
          void run("visibility", async () => {
            if (isPublic) {
              await actions.unpublish(storedTheme);
              toast.success(t("themeCreator.library.unpublished"));
            } else {
              await actions.publish(storedTheme);
              toast.success(t("themeCreator.library.published"));
            }
          })
        }
      >
        {isPublic
          ? t("themeCreator.actions.unpublishCommunity")
          : t("themeCreator.actions.publishCommunity")}
      </Button>
    );
  }

  if (loadedType !== "library" || !values.id) return null;

  const themeId = values.id;
  const isSaved = app.themes.isSaved(themeId);
  const inUse = spaceId
    ? space?.themeId === themeId
    : app.settings?.currentTheme === themeId;

  const applyLibraryTheme = () =>
    run("use", async () => {
      if (spaceId) {
        const formData = new FormData();
        formData.append("themeId", themeId);
        await app.rest.patchFormData(`/spaces/${spaceId}`, formData);
        const original = await app.rest.get<APITheme>(`/themes/${themeId}`);
        app.themes.add(original);
        if (space) {
          space.themeId = themeId;
          space.theme = original;
        }
        return;
      }

      if (!isSaved) await actions.save(themeId);
      const theme = app.themes.themes.get(themeId);
      if (theme) changeTheme(Theme.toEmotion(theme));
      app.settings?.setCurrentTheme(themeId);
      app.themes.setCurrentTheme(themeId);
    });

  const remixTheme = () =>
    run("remix", async () => {
      let remix: APITheme = await actions.remix(themeId, spaceId);
      if (isDirty) {
        const edited = values.adaptive
          ? applyAdaptiveThemeValues(values)
          : values;
        const path = spaceId
          ? `/spaces/${spaceId}/themes/${remix.id}`
          : `/@me/themes/${remix.id}`;
        remix = await app.rest.patch<APITheme, APITheme>(
          path,
          Theme.serialize(edited)
        );
        app.themes.update(remix);
      }
      creator.openTheme(remix, "custom");
      toast.success(t("themeCreator.library.remixed"));
    });

  return (
    <>
      <Tooltip content={tCommon("report.action")}>
        <IconButton
          size="sm"
          aria-label={tCommon("report.action")}
          onClick={() =>
            openModal(
              `report-theme-${themeId}`,
              <ReportContentModal
                targetType="theme"
                targetId={themeId}
                contentLabel={values.name}
                modalId={`report-theme-${themeId}`}
              />
            )
          }
        >
          <FlagIcon weight="fill" />
        </IconButton>
      </Tooltip>
      {!spaceId && (
        <Button
          size="sm"
          color="neutral"
          loading={pending === "save"}
          onClick={() =>
            void run("save", () =>
              isSaved ? actions.unsave(themeId) : actions.save(themeId)
            )
          }
        >
          {isSaved
            ? t("themeCreator.actions.unsave")
            : t("themeCreator.actions.save")}
        </Button>
      )}
      <Button
        size="sm"
        color="neutral"
        loading={pending === "remix"}
        onClick={() => void remixTheme()}
      >
        {t("themeCreator.actions.remix")}
      </Button>
      <Button
        size="sm"
        color="primary"
        loading={pending === "use"}
        disabled={inUse}
        onClick={() => void applyLibraryTheme()}
      >
        {inUse
          ? t("themeCreator.actions.inUse")
          : t("themeCreator.actions.use")}
      </Button>
    </>
  );
});
