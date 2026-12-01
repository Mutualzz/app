import type { ReactNode } from "react";

export interface SettingsSubcategory {
  id: string;
  titleKey: string;
  descriptionKey?: string;
}

export interface SettingsPage {
  id: string;
  titleKey: string;
  descriptionKey?: string;
  icon: ReactNode;
  fullWidth?: boolean;
  stacked?: boolean;
  subcategories: SettingsSubcategory[];
}

export interface SettingsCategory {
  id: string;
  titleKey?: string;
  pages: SettingsPage[];
}

interface SettingsVisibility<TContext> {
  isVisible?: (context: TContext) => boolean;
}

export type SettingsSubcategoryDefinition<TContext> = SettingsSubcategory &
  SettingsVisibility<TContext>;

export interface SettingsPageDefinition<TContext>
  extends Omit<SettingsPage, "subcategories">, SettingsVisibility<TContext> {
  subcategories?: SettingsSubcategoryDefinition<TContext>[];
}

export interface SettingsCategoryDefinition<TContext> extends Omit<
  SettingsCategory,
  "pages"
> {
  pages: SettingsPageDefinition<TContext>[];
}

export interface SettingsLocation {
  category: SettingsCategory;
  page: SettingsPage;
  subcategory: SettingsSubcategory | null;
}

export interface SettingsScrollRequest {
  id: string;
}

export interface SettingsDraft {
  saving: boolean;
  canSave: boolean;
  onSave: () => void;
  onReset: () => void;
}

export type SettingsAddressAliases = Record<string, string>;
