import { Button } from "@components/Button";
import { CustomFontRow } from "@components/FontPicker/CustomFontRow";
import {
  useFontActions,
  useFontLibrary,
  useMyFonts,
  type FontLibrarySort,
  type LibraryFont
} from "@components/FontPicker/useFonts";
import { LICENSE_LABEL_KEYS } from "@components/Modals/PublishFontModal";
import { ReportContentModal } from "@components/Modals/ReportContentModal";
import { useDebouncedQuery } from "@components/Staff/lookup/staffLookup";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { useGoogleFont } from "@hooks/useGoogleFont";
import { formatColor, formatCustomFontIdRef } from "@mutualzz/ui-core";
import { Input, Stack, Typography, useTheme } from "@mutualzz/ui-web";
import {
  BookmarkSimpleIcon,
  FlagIcon,
  MagnifyingGlassIcon
} from "@phosphor-icons/react";
import { observer } from "mobx-react-lite";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const FONT_LIBRARY_SORTS: FontLibrarySort[] = ["popular", "new"];

interface RowProps {
  font: LibraryFont;
  saved: boolean;
  own: boolean;
  hoverBackground: string;
}

const LibraryFontRow = observer(
  ({ font, saved, own, hoverBackground }: RowProps) => {
    const { t } = useTranslation("settings");
    const { t: tCommon } = useTranslation("common");
    const { openModal } = useModal();
    const fontActions = useFontActions();
    const { fontFamily } = useGoogleFont(formatCustomFontIdRef(font.id));

    const runAction = async (task: () => Promise<void>) => {
      try {
        await task();
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : t("fonts.actionFailed")
        );
      }
    };

    const detail = [
      font.owner.globalName ?? font.owner.username,
      t("fonts.uses", { count: font.useCount }),
      font.licenseKind === "unknown"
        ? null
        : t(LICENSE_LABEL_KEYS[font.licenseKind])
    ]
      .filter(Boolean)
      .join(" · ");

    const modalId = `report-font-${font.id}`;

    return (
      <CustomFontRow
        title={font.displayName}
        titleFontFamily={fontFamily}
        detail={detail}
        selected={false}
        selectedBackground={hoverBackground}
        hoverBackground={hoverBackground}
        actions={[
          ...(own
            ? []
            : [
                {
                  key: "save",
                  label: saved ? t("fonts.unsave") : t("fonts.save"),
                  icon: (
                    <BookmarkSimpleIcon weight={saved ? "fill" : "regular"} />
                  ),
                  alwaysVisible: true,
                  onClick: () =>
                    void runAction(() =>
                      saved
                        ? fontActions.unsave(font.id)
                        : fontActions.save(font.id)
                    )
                }
              ]),
          {
            key: "report",
            label: tCommon("report.action"),
            icon: <FlagIcon weight="fill" />,
            onClick: () =>
              openModal(
                modalId,
                <ReportContentModal
                  targetType="font"
                  targetId={font.id}
                  contentLabel={font.displayName}
                  modalId={modalId}
                />
              )
          }
        ]}
      />
    );
  }
);

export const FontLibraryBrowser = observer(() => {
  const { t } = useTranslation("settings");
  const app = useAppStore();
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<FontLibrarySort>("popular");
  const debouncedSearch = useDebouncedQuery(search.trim());
  const library = useFontLibrary(debouncedSearch, sort);
  const myFonts = useMyFonts();

  const hoverBackground = formatColor(theme.colors.neutral, {
    alpha: 10,
    format: "hexa"
  });
  const savedIds = new Set((myFonts.data?.saved ?? []).map((font) => font.id));
  const fonts = (library.data?.pages ?? []).flatMap((page) => page.fonts);

  return (
    <Stack
      direction="column"
      spacing={2}
      css={{ minWidth: 0, overflowX: "hidden" }}
    >
      <Input
        fullWidth
        size="sm"
        type="text"
        value={search}
        startDecorator={<MagnifyingGlassIcon />}
        aria-label={t("fonts.searchCommunity")}
        placeholder={t("fonts.searchCommunity")}
        onChange={(event) => setSearch(event.target.value)}
      />
      <Stack direction="row" spacing={0.5}>
        {FONT_LIBRARY_SORTS.map((option) => (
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
      <Stack direction="column" spacing={0.5}>
        {fonts.map((font) => (
          <LibraryFontRow
            key={font.id}
            font={font}
            saved={savedIds.has(font.id)}
            own={font.ownerId === app.account?.id}
            hoverBackground={hoverBackground}
          />
        ))}
      </Stack>
      {!library.isLoading && fonts.length === 0 && (
        <Typography level="body-sm" textColor="muted">
          {t("fonts.noFonts")}
        </Typography>
      )}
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
