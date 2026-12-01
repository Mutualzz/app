import type {
  SettingsAddressAliases,
  SettingsCategory,
  SettingsCategoryDefinition,
  SettingsLocation,
  SettingsPage
} from "./Settings.types";

export const getVisibleSettingsCategories = <TContext>(
  definitions: SettingsCategoryDefinition<TContext>[],
  context: TContext
): SettingsCategory[] => {
  const isVisible = (definition: {
    isVisible?: (context: TContext) => boolean;
  }) => definition.isVisible?.(context) ?? true;

  return definitions
    .map((category) => ({
      ...category,
      pages: category.pages.filter(isVisible).flatMap((page) => {
        const subcategories = page.subcategories?.filter(isVisible) ?? [];
        const isEmptied =
          !!page.subcategories?.length && subcategories.length === 0;

        return isEmptied ? [] : [{ ...page, subcategories }];
      })
    }))
    .filter((category) => category.pages.length > 0);
};

export const isStackedPage = (page: SettingsPage) =>
  !!page.stacked && page.subcategories.length > 1;

const getSubcategory = (page: SettingsPage, subcategoryId?: string) =>
  page.subcategories.find(({ id }) => id === subcategoryId) ??
  page.subcategories.at(0) ??
  null;

export const resolveSettingsLocation = (
  categories: SettingsCategory[],
  address = "",
  aliases: SettingsAddressAliases = {}
): SettingsLocation | null => {
  const [pageId, subcategoryId] = (aliases[address] ?? address).split("/");

  for (const category of categories) {
    const page = category.pages.find(({ id }) => id === pageId);
    if (page)
      return {
        category,
        page,
        subcategory: getSubcategory(page, subcategoryId)
      };
  }

  const category = categories.at(0);
  const page = category?.pages.at(0);
  if (!category || !page) return null;

  return { category, page, subcategory: getSubcategory(page) };
};
