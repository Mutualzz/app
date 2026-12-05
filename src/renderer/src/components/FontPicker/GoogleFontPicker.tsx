import {
  CustomFontRow,
  type CustomFontRowAction
} from "@components/FontPicker/CustomFontRow";
import {
  useCustomFontName,
  useFontActions,
  useMyFonts
} from "@components/FontPicker/useFonts";
import { IconButton } from "@components/IconButton";
import { ListSectionHeader } from "@components/ListSection";
import { BrowseFontsModal } from "@components/Modals/BrowseFontsModal";
import { DeleteConfirm } from "@components/Modals/DeleteConfirm";
import { PublishFontModal } from "@components/Modals/PublishFontModal";
import { Paper } from "@components/Paper";
import { Tooltip } from "@components/Tooltip";
import { useModal } from "@contexts/Modal.context";
import { useAppStore } from "@hooks/useStores";
import { useGoogleFont } from "@hooks/useGoogleFont";
import type { APIFont } from "@mutualzz/types";
import {
  DEFAULT_FONT_FAMILY,
  formatColor,
  formatCustomFontIdRef,
  getFontByFamily,
  isCustomFontRef,
  parseCustomFontId,
  resolveFontFamilyCss,
  searchFonts
} from "@mutualzz/ui-core";
import { isValidWebFontFamilyName } from "@mutualzz/validators";
import {
  Box,
  Divider,
  Input,
  Stack,
  Typography,
  useTheme
} from "@mutualzz/ui-web";
import {
  BookmarkSimpleIcon,
  CompassIcon,
  GlobeIcon,
  GlobeXIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  UploadSimpleIcon,
  XIcon
} from "@phosphor-icons/react";
import { useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { observer } from "mobx-react-lite";

interface Props {
  value: string | null | undefined;
  onChange: (family: string | null) => void;
  allowClear?: boolean;
  label?: string;
  description?: string;
  fontOwnerId?: string | null;
}

const providerLabel = (provider: "google" | "fontshare") =>
  provider === "fontshare" ? "Fontshare" : "Google / Bunny";

export const GoogleFontPicker = observer(
  ({
    value,
    onChange,
    allowClear = true,
    label,
    description,
    fontOwnerId
  }: Props) => {
    const { t } = useTranslation("common");
    const { t: tSettings } = useTranslation("settings");
    const { theme } = useTheme();
    const resolvedLabel = label ?? tSettings("fonts.label");
    const outlinedBorder = formatColor(theme.colors.neutral, {
      alpha: 30,
      format: "hexa"
    });
    const neutralSoftBg = formatColor(theme.colors.neutral, {
      alpha: 10,
      format: "hexa"
    });
    const primarySoftBg = formatColor(theme.colors.primary, {
      alpha: 10,
      format: "hexa"
    });
    const app = useAppStore();
    const uploadRef = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState("");
    const [uploading, setUploading] = useState(false);
    const [closedSections, setClosedSections] = useState<Set<string>>(
      () => new Set()
    );
    const { openModal } = useModal();
    const fontActions = useFontActions();
    const myFonts = useMyFonts();
    const customFontName = useCustomFontName(value);

    const ownerId = fontOwnerId ?? app.account?.id ?? null;
    const resolvedValue = value ?? DEFAULT_FONT_FAMILY;
    const { fontFamily } = useGoogleFont(resolvedValue, ownerId);

    const filteredFonts = searchFonts(query);
    const selectedFont = getFontByFamily(resolvedValue);
    const trimmedQuery = query.trim();
    const showCustomWebFont =
      trimmedQuery.length > 0 &&
      !selectedFont &&
      isValidWebFontFamilyName(trimmedQuery) &&
      !filteredFonts.some(
        (font) => font.family.toLowerCase() === trimmedQuery.toLowerCase()
      );

    const uploadFont = async (file: File) => {
      if (!ownerId) {
        toast.error(tSettings("fonts.signInToUpload"));
        return;
      }

      setUploading(true);
      try {
        const font = await fontActions.upload(file);
        onChange(formatCustomFontIdRef(font.id));
        toast.success(tSettings("fonts.uploadedSuccess"));
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : tSettings("fonts.uploadFailed")
        );
      } finally {
        setUploading(false);
        if (uploadRef.current) uploadRef.current.value = "";
      }
    };

    const runFontAction = async (action: () => Promise<unknown>) => {
      try {
        await action();
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : tSettings("fonts.actionFailed")
        );
      }
    };

    const lowerQuery = trimmedQuery.toLowerCase();
    const matchesQuery = (font: APIFont) =>
      !lowerQuery ||
      font.displayName.toLowerCase().includes(lowerQuery) ||
      !!font.familyName?.toLowerCase().includes(lowerQuery);

    const ownFonts = (myFonts.data?.fonts ?? []).filter(matchesQuery);
    const savedFonts = (myFonts.data?.saved ?? []).filter(matchesQuery);

    const canPublish = (font: APIFont) =>
      font.visibility === "private" && !font.restricted;

    const visibilityAction = (font: APIFont): CustomFontRowAction[] => {
      if (canPublish(font))
        return [
          {
            key: "publish",
            label: tSettings("fonts.publishAction"),
            icon: <GlobeIcon weight="fill" />,
            alwaysVisible: true,
            onClick: () =>
              openModal(
                `publish-font-${font.id}`,
                <PublishFontModal font={font} />
              )
          }
        ];
      if (font.visibility === "public")
        return [
          {
            key: "unpublish",
            label: tSettings("fonts.unpublish"),
            icon: <GlobeXIcon weight="fill" />,
            alwaysVisible: true,
            onClick: () =>
              void runFontAction(() => fontActions.unpublish(font.id))
          }
        ];
      if (font.restricted)
        return [
          {
            key: "restricted",
            label: tSettings("fonts.restricted"),
            icon: <GlobeIcon weight="fill" />,
            disabled: true,
            onClick: () => undefined
          }
        ];
      return [];
    };

    const ownFontActions = (font: APIFont): CustomFontRowAction[] => [
      ...(font.status === "removed" ? [] : visibilityAction(font)),
      {
        key: "delete",
        label: tSettings("fonts.delete"),
        icon: <TrashIcon weight="fill" />,
        color: "danger",
        alwaysVisible: true,
        onClick: () =>
          openModal(
            `delete-font-${font.id}`,
            <DeleteConfirm
              title={tSettings("fonts.delete")}
              description={tSettings("fonts.deleteDescription", {
                name: font.displayName
              })}
              onConfirm={() => fontActions.remove(font.id)}
            />
          )
      }
    ];

    const renderCustomFont = (
      font: APIFont,
      detail: string | undefined,
      actions: CustomFontRowAction[],
      titleNote?: string
    ) => {
      const ref = formatCustomFontIdRef(font.id);
      return (
        <CustomFontRow
          key={font.id}
          title={font.displayName}
          titleNote={titleNote}
          detail={detail}
          selected={resolvedValue === ref}
          selectedBackground={primarySoftBg}
          hoverBackground={neutralSoftBg}
          actions={actions}
          onSelect={font.status === "removed" ? undefined : () => onChange(ref)}
        />
      );
    };

    const customSections: { key: string; name: string; rows: ReactNode[] }[] = [
      {
        key: "own",
        name: tSettings("fonts.sections.own"),
        rows: ownFonts.map((font) =>
          renderCustomFont(
            font,
            undefined,
            ownFontActions(font),
            font.status === "removed"
              ? tSettings("fonts.removed")
              : font.visibility === "public"
                ? tSettings("fonts.public")
                : tSettings("fonts.private")
          )
        )
      },
      {
        key: "saved",
        name: tSettings("fonts.sections.saved"),
        rows: savedFonts.map((font) =>
          renderCustomFont(font, tSettings("fonts.savedLabel"), [
            {
              key: "unsave",
              label: tSettings("fonts.unsave"),
              icon: <BookmarkSimpleIcon weight="fill" />,
              onClick: () =>
                void runFontAction(() => fontActions.unsave(font.id))
            }
          ])
        )
      }
    ].filter((section) => section.rows.length > 0);

    const toggleSection = (key: string) =>
      setClosedSections((previous) => {
        const next = new Set(previous);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });

    const renderSection = (
      key: string,
      name: string,
      rows: ReactNode,
      withDivider: boolean
    ) => (
      <Stack key={key} direction="column" spacing={0.5}>
        {withDivider && <Divider css={{ opacity: 0.5, marginBlock: 8 }} />}
        <Box px={1.25} pt={withDivider ? 0 : 1}>
          <ListSectionHeader
            name={name}
            open={!closedSections.has(key)}
            onToggle={() => toggleSection(key)}
          />
        </Box>
        {!closedSections.has(key) && rows}
      </Stack>
    );

    const catalogRows =
      filteredFonts.length === 0 && !showCustomWebFont ? (
        <Typography level="body-xs" css={{ opacity: 0.65, px: 0.75, py: 0.5 }}>
          {trimmedQuery
            ? tSettings("fonts.noMatch", { query: trimmedQuery })
            : tSettings("fonts.noFonts")}
        </Typography>
      ) : (
        filteredFonts.map((font) => (
          <CustomFontRow
            key={font.id}
            title={font.family}
            detail={providerLabel(font.provider)}
            selected={font.family === resolvedValue}
            selectedBackground={primarySoftBg}
            hoverBackground={neutralSoftBg}
            onSelect={() => onChange(font.family)}
          />
        ))
      );

    const previewLabel = (() => {
      if (parseCustomFontId(resolvedValue)) {
        return customFontName
          ? tSettings("fonts.uploadedNamed", { name: customFontName })
          : tSettings("fonts.uploaded");
      }
      if (isCustomFontRef(resolvedValue)) {
        return tSettings("fonts.uploaded");
      }
      if (selectedFont) {
        return `${providerLabel(selectedFont.provider)} · ${selectedFont.category}`;
      }
      return resolvedValue;
    })();

    return (
      <Stack direction="column" spacing={2}>
        <Stack direction="column" spacing={0.5}>
          <Typography level="body-xs" fontWeight={600} css={{ opacity: 0.85 }}>
            {resolvedLabel}
          </Typography>
          {description && (
            <Typography
              level="body-xs"
              css={{ opacity: 0.55, lineHeight: 1.4 }}
            >
              {description}
            </Typography>
          )}
        </Stack>

        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tSettings("fonts.searchPlaceholder")}
          startDecorator={<MagnifyingGlassIcon />}
          endDecorator={
            <Stack direction="row" alignItems="center" spacing={0.5}>
              {query && (
                <XIcon
                  css={{ cursor: "pointer" }}
                  onClick={() => setQuery("")}
                />
              )}
              <Tooltip
                placement="top"
                content={
                  <Stack direction="column" spacing={0.25} maxWidth={260}>
                    <Typography level="body-sm" fontWeight={600}>
                      {t("uploadCustomFont")}
                    </Typography>
                    <Typography level="body-xs" css={{ opacity: 0.75 }}>
                      {tSettings("fonts.uploadHint")}
                    </Typography>
                  </Stack>
                }
              >
                <IconButton
                  size="sm"
                  aria-label={t("uploadCustomFont")}
                  loading={uploading}
                  disabled={!ownerId}
                  onClick={() => uploadRef.current?.click()}
                >
                  <UploadSimpleIcon />
                </IconButton>
              </Tooltip>
              <Tooltip content={tSettings("fonts.browse")} placement="top">
                <IconButton
                  size="sm"
                  aria-label={tSettings("fonts.browse")}
                  onClick={() =>
                    openModal("browse-fonts", <BrowseFontsModal />)
                  }
                >
                  <CompassIcon weight="fill" />
                </IconButton>
              </Tooltip>
            </Stack>
          }
          type="text"
        />

        <Paper
          variant="plain"
          borderRadius={10}
          p={1}
          direction="column"
          spacing={0.5}
          css={{
            maxHeight: 320,
            overflowY: "auto",
            overflowX: "hidden",
            border: `1px solid ${outlinedBorder}`
          }}
        >
          {allowClear && !query.trim() && (
            <Box
              px={1.25}
              py={1}
              borderRadius={8}
              onClick={() => onChange(null)}
              css={{
                cursor: "pointer",
                background:
                  resolvedValue === DEFAULT_FONT_FAMILY
                    ? primarySoftBg
                    : undefined,
                "&:hover": {
                  background: neutralSoftBg
                }
              }}
            >
              <Typography level="body-sm" fontWeight={600}>
                {tSettings("fonts.defaultOption", {
                  family: DEFAULT_FONT_FAMILY
                })}
              </Typography>
            </Box>
          )}

          {showCustomWebFont && (
            <Box
              px={1.25}
              py={1}
              borderRadius={8}
              onClick={() => onChange(trimmedQuery)}
              css={{
                cursor: "pointer",
                background:
                  resolvedValue.toLowerCase() === trimmedQuery.toLowerCase()
                    ? primarySoftBg
                    : undefined,
                "&:hover": {
                  background: neutralSoftBg
                }
              }}
            >
              <Typography level="body-sm" fontWeight={600}>
                {tSettings("fonts.useQuoted", { name: trimmedQuery })}
              </Typography>
              <Typography level="body-xs" css={{ opacity: 0.55 }}>
                {tSettings("fonts.loadFromProvider")}
              </Typography>
            </Box>
          )}

          {customSections.map((section, index) =>
            renderSection(section.key, section.name, section.rows, index > 0)
          )}

          {customSections.length > 0
            ? renderSection(
                "catalog",
                tSettings("fonts.sections.catalog"),
                catalogRows,
                true
              )
            : catalogRows}
        </Paper>

        <input
          ref={uploadRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadFont(file);
          }}
        />

        <Stack
          direction="row"
          alignItems="baseline"
          spacing={1}
          px={1.25}
          py={1}
          css={{
            borderRadius: 10,
            border: `1px solid ${outlinedBorder}`,
            background: neutralSoftBg
          }}
        >
          <Typography
            level="title-sm"
            css={{
              fontFamily: fontFamily ?? resolveFontFamilyCss(resolvedValue),
              minWidth: 0,
              flex: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {tSettings("fonts.pangram")}
          </Typography>
          <Typography
            level="body-xs"
            css={{
              opacity: 0.6,
              flexShrink: 0,
              maxWidth: "45%",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap"
            }}
          >
            {previewLabel}
          </Typography>
        </Stack>
      </Stack>
    );
  }
);
