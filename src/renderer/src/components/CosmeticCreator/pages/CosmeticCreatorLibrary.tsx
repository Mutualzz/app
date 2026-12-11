import { Button } from "@components/Button";
import type { CustomFontRowAction } from "@components/FontPicker/CustomFontRow";
import { ReportContentModal } from "@components/Modals/ReportContentModal";
import { ProfileLeaveConfirm } from "@components/Profile/editor/ProfileLeaveConfirm";
import { useDebouncedQuery } from "@components/Staff/lookup/staffLookup";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import type { APICosmetic } from "@mutualzz/types";
import { Input, Stack, Typography } from "@mutualzz/ui-web";
import {
  BookmarkSimpleIcon,
  CheckCircleIcon,
  CopyIcon,
  FlagIcon,
  XCircleIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { CosmeticRow } from "../CosmeticRow";
import {
  type CosmeticLibrarySort,
  useCosmeticActions,
  useCosmeticLibrary,
  useEquippedState,
  useMyCosmetics
} from "../useCosmetics";

const LIBRARY_SORTS: CosmeticLibrarySort[] = ["popular", "new"];

export const CosmeticCreatorLibrary = observer(() => {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const app = useAppStore();
  const { openModal } = useModal();
  const creator = app.cosmeticCreator;
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<CosmeticLibrarySort>("popular");
  const debouncedSearch = useDebouncedQuery(search.trim());
  const library = useCosmeticLibrary(
    creator.values.kind,
    debouncedSearch,
    sort
  );
  const { data: mine } = useMyCosmetics();
  const actions = useCosmeticActions();
  const equipped = useEquippedState(creator.values.kind, creator.spaceId);

  useEffect(() => () => creator.previewLibraryCosmetic(null), [creator]);

  const accountId = app.account?.id;
  const savedIds = new Set((mine?.saved ?? []).map((cosmetic) => cosmetic.id));
  const cosmetics = (library.data?.pages ?? []).flatMap(
    (page) => page.cosmetics
  );
  const unequipValue = creator.spaceId ? "main" : null;

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch {
      toast.error(t("cosmeticCreator.actionFailed"));
    }
  };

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

  const equipFromLibrary = (cosmetic: APICosmetic) =>
    run(async () => {
      if (!savedIds.has(cosmetic.id)) await actions.save(cosmetic.id);
      await actions.equip(creator.values.kind, cosmetic.id, creator.spaceId);
    });

  const remix = (cosmetic: APICosmetic) =>
    guard(() =>
      run(async () => {
        const copy = await actions.remix(cosmetic.id);
        creator.load(copy);
        creator.togglePage("details");
      })
    );

  const report = (cosmetic: APICosmetic) => {
    const modalId = `report-cosmetic-${cosmetic.id}`;
    openModal(
      modalId,
      <ReportContentModal
        targetType="cosmetic"
        targetId={cosmetic.id}
        contentLabel={cosmetic.name}
        modalId={modalId}
      />
    );
  };

  const rowActions = (cosmetic: APICosmetic): CustomFontRowAction[] => {
    const isEquipped = cosmetic.id === equipped.effectiveId;
    const isSaved = savedIds.has(cosmetic.id);
    const remixAction: CustomFontRowAction = {
      key: "remix",
      label: t("cosmeticCreator.actions.remix"),
      icon: <CopyIcon />,
      onClick: () => remix(cosmetic)
    };

    if (cosmetic.authorId === accountId) return [remixAction];

    return [
      {
        key: "use",
        label: isEquipped
          ? t("cosmeticCreator.actions.unequip")
          : t("cosmeticCreator.actions.use"),
        icon: isEquipped ? <XCircleIcon /> : <CheckCircleIcon />,
        onClick: () =>
          isEquipped
            ? run(() =>
                actions.equip(
                  creator.values.kind,
                  unequipValue,
                  creator.spaceId
                )
              )
            : equipFromLibrary(cosmetic)
      },
      {
        key: "save",
        label: isSaved
          ? t("cosmeticCreator.actions.unsave")
          : t(`cosmeticCreator.kindText.${creator.values.kind}.save`),
        icon: <BookmarkSimpleIcon weight={isSaved ? "fill" : "regular"} />,
        alwaysVisible: isSaved,
        onClick: () =>
          run(() =>
            isSaved ? actions.unsave(cosmetic.id) : actions.save(cosmetic.id)
          )
      },
      remixAction,
      {
        key: "report",
        label: tCommon("report.action"),
        icon: <FlagIcon weight="fill" />,
        onClick: () => report(cosmetic)
      }
    ];
  };

  const detail = (cosmetic: APICosmetic) =>
    [
      cosmetic.authorId === accountId
        ? t("cosmeticCreator.library.yours")
        : (cosmetic.author?.globalName ?? cosmetic.author?.username),
      cosmetic.id === equipped.effectiveId
        ? t("cosmeticCreator.yours.equipped")
        : null,
      t("fonts.uses", { count: cosmetic.useCount })
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <Stack direction="column" spacing={2}>
      <Input
        fullWidth
        size="sm"
        type="text"
        value={search}
        aria-label={t(`cosmeticCreator.kindText.${creator.values.kind}.search`)}
        placeholder={t(
          `cosmeticCreator.kindText.${creator.values.kind}.search`
        )}
        onChange={(event) => setSearch(event.target.value)}
      />
      <Stack direction="row" spacing={0.5}>
        {LIBRARY_SORTS.map((option) => (
          <Button
            key={option}
            size="sm"
            variant={option === sort ? "soft" : "plain"}
            aria-pressed={option === sort}
            onClick={() => setSort(option)}
          >
            {t(`themeCreator.library.${option}`)}
          </Button>
        ))}
      </Stack>

      <Stack direction="column" spacing={1}>
        {cosmetics.map((cosmetic) => (
          <CosmeticRow
            key={cosmetic.id}
            kind={cosmetic.kind}
            name={cosmetic.name}
            detail={detail(cosmetic)}
            spec={cosmetic.spec}
            selected={creator.libraryPreview?.id === cosmetic.id}
            actions={rowActions(cosmetic)}
            onSelect={() =>
              creator.previewLibraryCosmetic(
                creator.libraryPreview?.id === cosmetic.id ? null : cosmetic
              )
            }
          />
        ))}
        {!library.isLoading && cosmetics.length === 0 && (
          <Typography level="body-sm" textColor="muted">
            {t(`cosmeticCreator.kindText.${creator.values.kind}.libraryEmpty`)}
          </Typography>
        )}
      </Stack>

      {library.hasNextPage && (
        <Button
          size="sm"
          color="neutral"
          loading={library.isFetchingNextPage}
          onClick={() => void library.fetchNextPage()}
        >
          {t("themeCreator.library.loadMore")}
        </Button>
      )}
    </Stack>
  );
});
