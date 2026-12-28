import { Button } from "@components/Button";
import { InputWithLabel } from "@components/InputWithLabel";
import { DeleteApplicationConfirm } from "@components/Modals/DeleteApplicationConfirm";
import { SettingsCard } from "@components/Settings/SettingsCard";
import { useSettingsDraft } from "@components/Settings/useSettingsDraft";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { formatRestError } from "@mutualzz/client";
import type { APIApplication } from "@mutualzz/types";
import { Stack, Textarea, Typography } from "@mutualzz/ui-web";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { copyText } from "@utils/copyText";
import { jxlAccept } from "@utils/jxl";
import { isSafetyFilterError } from "@utils/safetyFilter";
import { observer } from "mobx-react-lite";
import { type ChangeEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { ApplicationIcon } from "./ApplicationIcon";
import { APPLICATIONS_QUERY_KEY } from "./useApplications";

interface Props {
  application: APIApplication;
  onDeleted: () => void;
}

export const ApplicationGeneral = observer(
  ({ application, onDeleted }: Props) => {
    const { t } = useTranslation("settings");
    const app = useAppStore();
    const { openModal } = useModal();
    const queryClient = useQueryClient();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [name, setName] = useState(application.name);
    const [description, setDescription] = useState(
      application.description ?? ""
    );

    const replaceInCache = (updated: APIApplication) =>
      queryClient.setQueryData<APIApplication[]>(
        APPLICATIONS_QUERY_KEY,
        (previous) =>
          previous?.map((existing) =>
            existing.id === updated.id ? updated : existing
          )
      );

    const { mutate: save, isPending: saving } = useMutation({
      mutationFn: () =>
        app.rest.patch<APIApplication>(`/applications/${application.id}`, {
          name,
          description: description.trim() || null
        }),
      onSuccess: (updated) => {
        replaceInCache(updated);
        setName(updated.name);
        setDescription(updated.description ?? "");
        toast.success(t("applications.saved"));
      },
      onError: (error) =>
        toast.error(formatRestError(error, t("applications.error")))
    });

    const { mutate: uploadIcon, isPending: uploading } = useMutation({
      mutationFn: (file: File) => {
        const formData = new FormData();
        formData.append("icon", file);
        return app.rest.putFormData<APIApplication>(
          `/applications/${application.id}/icon`,
          formData
        );
      },
      onSuccess: replaceInCache,
      onError: (error) => {
        if (isSafetyFilterError(error)) return;
        toast.error(formatRestError(error, t("applications.error")));
      }
    });

    const { mutate: removeIcon, isPending: removingIcon } = useMutation({
      mutationFn: () =>
        app.rest.delete<APIApplication>(`/applications/${application.id}/icon`),
      onSuccess: replaceInCache,
      onError: (error) =>
        toast.error(formatRestError(error, t("applications.error")))
    });

    const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) uploadIcon(file);
    };

    const handleDelete = () =>
      openModal(
        "delete-application",
        <DeleteApplicationConfirm
          name={application.name}
          onConfirm={async () => {
            try {
              await app.rest.delete(`/applications/${application.id}`);
            } catch (error) {
              toast.error(formatRestError(error, t("applications.error")));
              throw error;
            }
            onDeleted();
            queryClient.setQueryData<APIApplication[]>(
              APPLICATIONS_QUERY_KEY,
              (previous) => previous?.filter(({ id }) => id !== application.id)
            );
            toast.success(t("applications.deleted"));
          }}
        />
      );

    const copyId = async () => {
      await copyText(application.id);
      toast.success(t("applications.copied"));
    };

    const dirty =
      name !== application.name ||
      description.trim() !== (application.description ?? "");
    const busy = saving || uploading || removingIcon;

    useSettingsDraft({
      dirty,
      saving,
      canSave: !busy && name.trim().length >= 2,
      onSave: () => save(),
      onReset: () => {
        setName(application.name);
        setDescription(application.description ?? "");
      }
    });

    return (
      <>
        <SettingsCard
          title={t("applications.icon")}
          description={t("applications.iconHint")}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <ApplicationIcon application={application} size={80} />
            <input
              ref={fileInputRef}
              type="file"
              accept={`image/png,image/jpeg,image/webp${jxlAccept()}`}
              onChange={handleFile}
              css={{ display: "none" }}
            />
            <Button
              size="sm"
              variant="outlined"
              disabled={busy}
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {t("applications.uploadIcon")}
            </Button>
            {application.icon && (
              <Button
                size="sm"
                variant="plain"
                color="neutral"
                disabled={busy}
                onClick={() => removeIcon()}
              >
                {t("applications.removeIcon")}
              </Button>
            )}
          </Stack>
        </SettingsCard>

        <SettingsCard>
          <InputWithLabel
            name={`application-name-${application.id}`}
            label={t("applications.name")}
            value={name}
            maxLength={32}
            onChange={(event) => setName(event.target.value)}
          />
          <Stack direction="column" spacing={0.5}>
            <Typography fontWeight={500}>
              {t("applications.description")}
            </Typography>
            <Textarea
              value={description}
              maxLength={400}
              rows={3}
              placeholder={t("applications.descriptionPlaceholder")}
              onChange={(event) => setDescription(event.target.value)}
            />
          </Stack>
        </SettingsCard>

        <SettingsCard
          title={t("applications.applicationId")}
          description={t("applications.applicationIdDescription")}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Typography
              level="body-sm"
              fontFamily="monospace"
              css={{ userSelect: "text" }}
            >
              {application.id}
            </Typography>
            <Button size="sm" variant="outlined" onClick={() => void copyId()}>
              {t("applications.copyId")}
            </Button>
          </Stack>
        </SettingsCard>

        <Button
          variant="outlined"
          color="danger"
          disabled={busy}
          onClick={handleDelete}
          css={{ alignSelf: "flex-start" }}
        >
          {t("applications.delete")}
        </Button>
      </>
    );
  }
);
