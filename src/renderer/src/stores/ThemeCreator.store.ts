import {
  baseDarkTheme,
  baseLightTheme,
  type ThemeStyle,
  type ThemeType,
  type ColorLike,
  isValidGradient,
  extractColors,
  createColor,
  type ThemeWallpaper
} from "@mutualzz/ui-core";
import type { APITheme } from "@mutualzz/types";
import { type IObservableArray, makeAutoObservable, observable } from "mobx";
import { Theme } from "@stores/objects/Theme";
import { applyAdaptiveThemeValues } from "@utils/adaptation";
import {
  baseTypographyLevels,
  type TypographyGroup,
  typographyGroups
} from "@renderer/components/ThemeCreator/typographyGroups";

type ApiErrors = Record<string, string>;

const HISTORY_LIMIT = 100;
const HISTORY_COALESCE_MS = 400;

export type ThemeCreatorPage =
  | "library"
  | "details"
  | "base"
  | "feedback"
  | "typography"
  | "wallpaper"
  | "adaptive";

export type ThemeCreatorLoadedType = "default" | "draft" | "custom";

export type ThemeCreatorFilter = ThemeType | ThemeStyle | "adaptive";

type ThemeColorKey = Exclude<keyof APITheme["colors"], "common">;
type ThemeCommonColorKey = keyof APITheme["colors"]["common"];
type ThemeTextColorKey = keyof APITheme["typography"]["colors"];

export class ThemeCreatorStore {
  currentPage: ThemeCreatorPage = "details";
  panelOpen = false;
  baseline = "";
  values: APITheme;
  filters: IObservableArray<ThemeCreatorFilter> = observable.array([]);
  loadedType: ThemeCreatorLoadedType = "default";
  errors: ApiErrors = {};
  userInteracted = false;
  spaceId: string | null = null;
  pendingBackgroundFile: File | null = null;
  pendingBackgroundPreviewUrl: string | null = null;
  pendingBackgroundVideoUrl: string | null = null;
  pendingBackgroundVideoLoading = false;
  clearBackgroundImage = false;
  past: APITheme[] = [];
  future: APITheme[] = [];
  lastChangeAt = 0;
  private readonly prefersDark: boolean;

  constructor(prefersDark: boolean) {
    this.prefersDark = prefersDark;

    const base = this.prefersDark ? baseDarkTheme : baseLightTheme;

    this.values = Theme.serialize({
      ...base,
      id: "",
      name: "",
      description: ""
    });

    this.baseline = JSON.stringify(this.values);

    makeAutoObservable(
      this,
      {
        past: observable.ref,
        future: observable.ref,
        lastChangeAt: false
      },
      {
        autoBind: true
      }
    );
  }

  get nameEmpty() {
    return this.values.name.trim() === "";
  }

  get isDirty() {
    return (
      JSON.stringify(this.values) !== this.baseline ||
      !!this.pendingBackgroundFile ||
      this.clearBackgroundImage
    );
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  get previewBackgroundImageUrl() {
    if (this.clearBackgroundImage) return null;
    if (this.pendingBackgroundPreviewUrl)
      return this.pendingBackgroundPreviewUrl;
    return Theme.resolveBackgroundImageUrl(this.values);
  }

  buildPreviewEmotion() {
    let previewThemeValues = this.values;

    if (this.values.adaptive)
      previewThemeValues = Theme.serialize(
        applyAdaptiveThemeValues(this.values)
      );

    const emotion = Theme.toEmotion(previewThemeValues);
    const backgroundImageUrl = this.clearBackgroundImage
      ? null
      : (this.pendingBackgroundPreviewUrl ?? emotion.backgroundImageUrl);

    return {
      ...emotion,
      backgroundImage: this.clearBackgroundImage
        ? null
        : emotion.backgroundImage,
      backgroundImageUrl,
      backgroundVideoUrl: this.clearBackgroundImage
        ? null
        : this.pendingBackgroundPreviewUrl
          ? this.pendingBackgroundVideoUrl
          : emotion.backgroundVideoUrl
    };
  }

  setCurrentPage(page: ThemeCreatorPage) {
    this.currentPage = page;
  }

  setErrors(errors: ApiErrors) {
    this.errors = errors;
  }

  setValues(newValues: Partial<APITheme>) {
    this.recordHistory();
    this.values = Theme.serialize({ ...this.values, ...newValues });

    if (!this.userInteracted) this.userInteracted = true;
    if (this.loadedType === "default") this.loadedType = "custom";
    this.errors = {};
  }

  private recordHistory() {
    const now = Date.now();
    if (now - this.lastChangeAt >= HISTORY_COALESCE_MS) {
      this.past = [...this.past, this.values].slice(-HISTORY_LIMIT);
    }
    this.future = [];
    this.lastChangeAt = now;
  }

  undo() {
    const previousValues = this.past.at(-1);
    if (!previousValues) return;
    this.past = this.past.slice(0, -1);
    this.future = [this.values, ...this.future];
    this.restoreValues(previousValues);
  }

  redo() {
    const [nextValues, ...remainingFuture] = this.future;
    if (!nextValues) return;
    this.future = remainingFuture;
    this.past = [...this.past, this.values];
    this.restoreValues(nextValues);
  }

  private restoreValues(restoredValues: APITheme) {
    this.values = restoredValues;
    this.lastChangeAt = 0;
    this.errors = {};
  }

  clearHistory() {
    this.past = [];
    this.future = [];
    this.lastChangeAt = 0;
  }

  togglePage(page: ThemeCreatorPage) {
    if (this.panelOpen && this.currentPage === page) {
      this.panelOpen = false;
      return;
    }

    this.currentPage = page;
    this.panelOpen = true;
  }

  closePanel() {
    this.panelOpen = false;
  }

  setColor(key: ThemeColorKey, color: ColorLike) {
    this.setValues({ colors: { ...this.values.colors, [key]: color } });
  }

  setCommonColor(key: ThemeCommonColorKey, color: ColorLike) {
    this.setValues({
      colors: {
        ...this.values.colors,
        common: { ...this.values.colors.common, [key]: color }
      }
    });
  }

  setTextColor(key: ThemeTextColorKey, color: ColorLike) {
    this.setValues({
      typography: {
        ...this.values.typography,
        colors: { ...this.values.typography.colors, [key]: color }
      }
    });
  }

  setFontFamily(family: string | null | undefined) {
    if (!family) return;
    this.setValues({
      typography: { ...this.values.typography, fontFamily: family }
    });
  }

  setBackground(color: ColorLike) {
    const gradientStops = isValidGradient(color)
      ? (extractColors(color) ?? [])
      : [];
    const isGradient = gradientStops.length > 0;
    const isDark = createColor(gradientStops[0] ?? color).isDark();

    this.setValues({
      type: isDark ? "dark" : "light",
      style: isGradient ? "gradient" : "normal",
      colors: { ...this.values.colors, background: color }
    });
  }

  setWallpaperValue(key: keyof ThemeWallpaper, value: number) {
    this.setValues({ wallpaper: { ...this.values.wallpaper, [key]: value } });
  }

  resetWallpaperValue(key: keyof ThemeWallpaper) {
    const { [key]: _removed, ...remainingValues } = this.values.wallpaper ?? {};
    this.setValues({
      wallpaper:
        Object.keys(remainingValues).length > 0 ? remainingValues : null
    });
  }

  setTextScale(group: TypographyGroup, scalePercent: number) {
    const levels = { ...this.values.typography.levels };
    for (const level of typographyGroups[group]) {
      levels[level] = {
        ...baseTypographyLevels[level],
        ...levels[level],
        fontSize: Math.round(
          (baseTypographyLevels[level].fontSize * scalePercent) / 100
        )
      };
    }
    this.setValues({ typography: { ...this.values.typography, levels } });
  }

  resetToBaseTheme() {
    const base = this.prefersDark ? baseDarkTheme : baseLightTheme;
    this.clearHistory();

    this.values = Theme.serialize({
      ...base,
      id: "",
      name: "",
      description: ""
    });

    this.loadedType = "default";
    this.userInteracted = false;
    this.errors = {};
    this.currentPage = "details";
    this.clearPendingBackground();
    this.markSaved();
  }

  loadValues(theme: APITheme) {
    this.clearPendingBackground();
    this.clearHistory();
    if (this.loadedType === "default") {
      this.values = Theme.serialize({
        ...this.values,
        ...theme,
        id: "",
        name: "",
        description: ""
      });
      if (this.userInteracted) this.userInteracted = false;
      this.markSaved();
      return;
    }

    this.values = Theme.serialize(theme);
    if (!this.userInteracted) this.userInteracted = true;
    this.markSaved();
  }

  addFilter(filter: ThemeCreatorFilter) {
    if (!this.filters.includes(filter)) this.filters.push(filter);
  }

  removeFilter(filter: ThemeCreatorFilter) {
    if (!this.filters.includes(filter)) return;
    this.filters.remove(filter);
  }

  setFilters(filters: ThemeCreatorFilter[]) {
    this.filters.replace(filters);
  }

  resetFilters() {
    this.filters.clear();
  }

  filter(themes: Theme[]) {
    if (this.filters.length === 0) return themes;

    return themes.filter((theme) =>
      this.filters.some(
        (filter) =>
          theme.type === filter ||
          theme.style === filter ||
          (filter === "adaptive" && theme.adaptive)
      )
    );
  }

  setLoadedType(type: ThemeCreatorLoadedType) {
    this.loadedType = type;
  }

  markSaved() {
    this.baseline = JSON.stringify(this.values);
  }

  openTheme(theme: APITheme, source: ThemeCreatorLoadedType) {
    this.loadedType = source;
    this.loadValues(theme);
  }

  setSpaceId(spaceId: string | null) {
    if (this.spaceId === spaceId) return;
    this.spaceId = spaceId;
    this.resetToBaseTheme();
  }

  setPendingBackgroundFile(file: File | null) {
    if (this.pendingBackgroundPreviewUrl) {
      URL.revokeObjectURL(this.pendingBackgroundPreviewUrl);
    }
    this.releasePendingBackgroundVideo();
    this.pendingBackgroundFile = file;
    this.pendingBackgroundPreviewUrl = file ? URL.createObjectURL(file) : null;
    this.clearBackgroundImage = false;
    if (!this.userInteracted) this.userInteracted = true;
  }

  markClearBackgroundImage() {
    if (this.pendingBackgroundPreviewUrl) {
      URL.revokeObjectURL(this.pendingBackgroundPreviewUrl);
    }
    this.releasePendingBackgroundVideo();
    this.pendingBackgroundFile = null;
    this.pendingBackgroundPreviewUrl = null;
    this.clearBackgroundImage = true;
    if (!this.userInteracted) this.userInteracted = true;
  }

  setPendingBackgroundVideoLoading(file: File, loading: boolean) {
    if (this.pendingBackgroundFile !== file) return;
    this.pendingBackgroundVideoLoading = loading;
  }

  setPendingBackgroundVideo(file: File, video: Blob) {
    if (this.pendingBackgroundFile !== file) return;
    this.releasePendingBackgroundVideo();
    this.pendingBackgroundVideoUrl = URL.createObjectURL(video);
  }

  private releasePendingBackgroundVideo() {
    if (this.pendingBackgroundVideoUrl) {
      URL.revokeObjectURL(this.pendingBackgroundVideoUrl);
    }
    this.pendingBackgroundVideoUrl = null;
    this.pendingBackgroundVideoLoading = false;
  }

  clearPendingBackground() {
    if (this.pendingBackgroundPreviewUrl) {
      URL.revokeObjectURL(this.pendingBackgroundPreviewUrl);
    }
    this.releasePendingBackgroundVideo();
    this.pendingBackgroundFile = null;
    this.pendingBackgroundPreviewUrl = null;
    this.clearBackgroundImage = false;
  }
}
