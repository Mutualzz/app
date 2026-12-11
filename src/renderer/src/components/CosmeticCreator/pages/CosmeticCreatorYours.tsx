import { Button } from "@components/Button";
import type { CustomFontRowAction } from "@components/FontPicker/CustomFontRow";
import { ListSectionHeader } from "@components/ListSection";
import { DeleteConfirm } from "@components/Modals/DeleteConfirm";
import { ProfileLeaveConfirm } from "@components/Profile/editor/ProfileLeaveConfirm";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APICosmetic, APICosmeticSpec } from "@mutualzz/types";
import { Stack, Typography } from "@mutualzz/ui-web";
import {
  BookmarkSimpleIcon,
  CheckCircleIcon,
  GlobeIcon,
  GlobeXIcon,
  ProhibitIcon,
  TrashIcon,
  UserCircleIcon,
  XCircleIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { CosmeticRow } from "../CosmeticRow";
import {
  type EquipValue,
  useCosmeticActions,
  useEquippedState,
  useMyCosmetics
} from "../useCosmetics";

type SectionKey = "mine" | "saved";

const EMPTY_SPEC: APICosmeticSpec = { layers: [] };

export const CosmeticCreatorYours = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { openModal } = useModal();
  const creator = app.cosmeticCreator;
  const { data } = useMyCosmetics();
  const actions = useCosmeticActions();
  const kind = creator.values.kind;
  const equipped = useEquippedState(kind, creator.spaceId);
  const [closedSections, setClosedSections] = useState<Set<SectionKey>>(
    new Set()
  );

  const ownCosmetics = (data?.cosmetics ?? []).filter(
    (cosmetic) => cosmetic.kind === kind
  );
  const savedCosmetics = (data?.saved ?? []).filter(
    (cosmetic) => cosmetic.kind === kind
  );
  const wearing =
    [...ownCosmetics, ...savedCosmetics].find(
      (cosmetic) => cosmetic.id === equipped.effectiveId
    ) ?? null;
  const spaceName = creator.spaceId
    ? app.spaces.get(creator.spaceId)?.name
    : null;
  const unequipValue: EquipValue = creator.spaceId ? "main" : null;

  const guard = (action: () => void) => {
    if (!creator.isDirty) {
      action();
      return;
    }
    openModal(
      "cosmetic-creator-discard",
      <ProfileLeaveConfirm onConfirm={action} />
    );
  };

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch {
      toast.error(t("cosmeticCreator.actionFailed"));
    }
  };

  const equip = (value: EquipValue) =>
    run(() => actions.equip(kind, value, creator.spaceId));

  const toggleSection = (key: SectionKey) =>
    setClosedSections((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const confirmDelete = (cosmetic: APICosmetic) =>
    openModal(
      "cosmetic-delete",
      <DeleteConfirm
        title={t("cosmeticCreator.delete.title")}
        description={t("cosmeticCreator.delete.description", {
          name: cosmetic.name
        })}
        onConfirm={() =>
          run(async () => {
            await actions.remove(cosmetic.id);
            if (creator.values.id === cosmetic.id) creator.startNew(kind);
          })
        }
      />
    );

  const equipAction = (cosmetic: APICosmetic): CustomFontRowAction => {
    const isEquipped = cosmetic.id === equipped.effectiveId;
    return {
      key: "equip",
      label: isEquipped
        ? t("cosmeticCreator.actions.unequip")
        : t("cosmeticCreator.actions.equip"),
      icon: isEquipped ? <XCircleIcon /> : <CheckCircleIcon />,
      disabled: cosmetic.status === "removed",
      onClick: () => equip(isEquipped ? unequipValue : cosmetic.id)
    };
  };

  const ownActions = (cosmetic: APICosmetic): CustomFontRowAction[] => {
    const isPublic = cosmetic.visibility === "public";
    return [
      equipAction(cosmetic),
      {
        key: "publish",
        label: isPublic
          ? t("cosmeticCreator.actions.unpublish")
          : t("cosmeticCreator.actions.publish"),
        icon: isPublic ? <GlobeXIcon /> : <GlobeIcon />,
        disabled: cosmetic.status === "removed",
        onClick: () =>
          run(() =>
            isPublic
              ? actions.unpublish(cosmetic.id)
              : actions.publish(cosmetic.id)
          )
      },
      {
        key: "delete",
        label: t("cosmeticCreator.actions.delete"),
        icon: <TrashIcon />,
        color: "danger",
        onClick: () => confirmDelete(cosmetic)
      }
    ];
  };

  const savedActions = (cosmetic: APICosmetic): CustomFontRowAction[] => [
    equipAction(cosmetic),
    {
      key: "unsave",
      label: t("cosmeticCreator.actions.unsave"),
      icon: <BookmarkSimpleIcon weight="fill" />,
      onClick: () => run(() => actions.unsave(cosmetic.id))
    }
  ];

  const ownDetail = (cosmetic: APICosmetic) => {
    const visibility =
      cosmetic.status === "removed"
        ? t("cosmeticCreator.yours.removed")
        : cosmetic.visibility === "public"
          ? t("cosmeticCreator.yours.public")
          : t("cosmeticCreator.yours.private");
    return cosmetic.id === equipped.effectiveId
      ? `${t("cosmeticCreator.yours.equipped")} · ${visibility}`
      : visibility;
  };

  const wearingDetail = (cosmetic: APICosmetic) =>
    cosmetic.authorId === app.account?.id
      ? t("cosmeticCreator.library.yours")
      : (cosmetic.author?.globalName ?? cosmetic.author?.username);

  const wearingActions: CustomFontRowAction[] = creator.spaceId
    ? [
        ...(!equipped.usingMain
          ? [
              {
                key: "useMain",
                label: t("cosmeticCreator.actions.useMain"),
                icon: <UserCircleIcon />,
                alwaysVisible: true,
                onClick: () => equip("main")
              }
            ]
          : []),
        ...(!equipped.noneHere
          ? [
              {
                key: "noneHere",
                label: t("cosmeticCreator.actions.noneHere"),
                icon: <ProhibitIcon />,
                alwaysVisible: true,
                onClick: () => equip(null)
              }
            ]
          : [])
      ]
    : equipped.effectiveId
      ? [
          {
            key: "unequip",
            label: t("cosmeticCreator.actions.unequip"),
            icon: <XCircleIcon />,
            alwaysVisible: true,
            onClick: () => equip(null)
          }
        ]
      : [];

  const savedDetail = (cosmetic: APICosmetic) => {
    const author = cosmetic.author?.globalName ?? cosmetic.author?.username;
    if (cosmetic.id !== equipped.effectiveId) return author;
    return author
      ? `${t("cosmeticCreator.yours.equipped")} · ${author}`
      : t("cosmeticCreator.yours.equipped");
  };

  return (
    <Stack direction="column" spacing={3}>
      <Stack direction="column" spacing={1}>
        <Typography level="label-xs" textColor="muted">
          {spaceName
            ? t("cosmeticCreator.yours.wearingSpace", { space: spaceName })
            : t("cosmeticCreator.yours.wearingMain")}
        </Typography>
        <CosmeticRow
          kind={kind}
          name={
            wearing
              ? wearing.name
              : equipped.noneHere
                ? t(`cosmeticCreator.kindText.${kind}.noneHere`)
                : t("cosmeticCreator.yours.nothing")
          }
          detail={wearing ? wearingDetail(wearing) : undefined}
          spec={wearing?.spec ?? EMPTY_SPEC}
          selected={false}
          actions={wearingActions}
          onSelect={
            wearing && wearing.authorId === app.account?.id
              ? () => guard(() => creator.load(wearing))
              : undefined
          }
        />
      </Stack>

      <Stack direction="column" spacing={1}>
        <ListSectionHeader
          name={t(`cosmeticCreator.kindText.${kind}.mine`)}
          open={!closedSections.has("mine")}
          onToggle={() => toggleSection("mine")}
        />
        {!closedSections.has("mine") &&
          (ownCosmetics.length ? (
            ownCosmetics.map((cosmetic) => (
              <CosmeticRow
                key={cosmetic.id}
                kind={kind}
                name={cosmetic.name}
                detail={ownDetail(cosmetic)}
                spec={cosmetic.spec}
                selected={creator.values.id === cosmetic.id}
                actions={ownActions(cosmetic)}
                onSelect={() => guard(() => creator.load(cosmetic))}
              />
            ))
          ) : (
            <Stack direction="column" alignItems="flex-start" spacing={1}>
              <Typography level="body-sm" textColor="muted">
                {t(`cosmeticCreator.kindText.${kind}.empty`)}
              </Typography>
              <Button
                size="sm"
                color="primary"
                onClick={() => creator.togglePage("new")}
              >
                {t(`cosmeticCreator.kindText.${kind}.new`)}
              </Button>
            </Stack>
          ))}
      </Stack>

      {savedCosmetics.length > 0 && (
        <Stack direction="column" spacing={1}>
          <ListSectionHeader
            name={t(`cosmeticCreator.kindText.${kind}.saved`)}
            open={!closedSections.has("saved")}
            onToggle={() => toggleSection("saved")}
          />
          {!closedSections.has("saved") &&
            savedCosmetics.map((cosmetic) => (
              <CosmeticRow
                key={cosmetic.id}
                kind={kind}
                name={cosmetic.name}
                detail={savedDetail(cosmetic)}
                spec={cosmetic.spec}
                selected={false}
                actions={savedActions(cosmetic)}
                onSelect={() =>
                  equip(
                    cosmetic.id === equipped.effectiveId
                      ? unequipValue
                      : cosmetic.id
                  )
                }
              />
            ))}
        </Stack>
      )}
    </Stack>
  );
});
