import { useAppStore } from "@hooks/useStores";
import type { APIFont, APIUser, FontLicenseKind } from "@mutualzz/types";
import { parseCustomFontId } from "@mutualzz/ui-core";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData
} from "@tanstack/react-query";

export type DeclarableFontLicense = Exclude<FontLicenseKind, "unknown">;

export const DECLARABLE_FONT_LICENSES: DeclarableFontLicense[] = [
  "ofl",
  "apache",
  "ufl",
  "cc0",
  "owned"
];

export type LibraryFont = APIFont & {
  owner: Pick<APIUser, "id" | "username" | "globalName" | "avatar">;
};

interface MyFontsResponse {
  fonts: APIFont[];
  saved: APIFont[];
}

interface LibraryResponse {
  fonts: LibraryFont[];
  hasMore: boolean;
}

const FONTS_QUERY_KEY = ["fonts"] as const;
const LIBRARY_PAGE_SIZE = 30;

const FONT_MIME_TYPES: Record<string, string> = {
  ttf: "font/ttf",
  otf: "font/otf",
  woff: "font/woff",
  woff2: "font/woff2"
};

const withFontMimeType = (file: File) => {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = FONT_MIME_TYPES[extension];
  return mimeType && file.type !== mimeType
    ? new File([file], file.name, { type: mimeType })
    : file;
};

export function useMyFonts() {
  const app = useAppStore();

  return useQuery({
    queryKey: ["fonts", "mine"],
    queryFn: () => app.rest.get<MyFontsResponse>("/@me/fonts"),
    enabled: !!app.account,
    staleTime: 60_000
  });
}

export type FontLibrarySort = "popular" | "new";

export function useFontLibrary(query: string, sort: FontLibrarySort) {
  const app = useAppStore();

  return useInfiniteQuery({
    queryKey: ["fonts", "library", query, sort],
    queryFn: ({ pageParam }) =>
      app.rest.get<LibraryResponse>("/fonts/library", {
        limit: LIBRARY_PAGE_SIZE,
        offset: pageParam,
        sort,
        ...(query ? { query } : {})
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) =>
      lastPage.hasMore ? pages.length * LIBRARY_PAGE_SIZE : undefined,
    enabled: !!app.account,
    staleTime: 60_000
  });
}

export function useCustomFontName(value: string | null | undefined) {
  const queryClient = useQueryClient();
  const { data } = useMyFonts();
  const fontId = parseCustomFontId(value);
  if (!fontId) return null;

  const ownAndSaved = [...(data?.fonts ?? []), ...(data?.saved ?? [])];
  const libraryFonts = queryClient
    .getQueriesData<InfiniteData<LibraryResponse>>({
      queryKey: [...FONTS_QUERY_KEY, "library"]
    })
    .flatMap(([, data]) => data?.pages.flatMap((page) => page.fonts) ?? []);

  const font = [...ownAndSaved, ...libraryFonts].find(
    (candidate) => candidate.id === fontId
  );
  return font?.displayName ?? null;
}

export function useFontActions() {
  const app = useAppStore();
  const queryClient = useQueryClient();

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: FONTS_QUERY_KEY });

  return {
    upload: async (file: File) => {
      const formData = new FormData();
      formData.append("file", withFontMimeType(file));
      const font = await app.rest.postFormData<APIFont>("/@me/fonts", formData);
      await refresh();
      return font;
    },
    publish: async (
      fontId: string,
      declaration?: { licenseKind: DeclarableFontLicense; confirmRights: true }
    ) => {
      await app.rest.put(`/@me/fonts/${fontId}/publish`, declaration ?? {});
      await refresh();
    },
    unpublish: async (fontId: string) => {
      await app.rest.delete(`/@me/fonts/${fontId}/publish`);
      await refresh();
    },
    remove: async (fontId: string) => {
      await app.rest.delete(`/@me/fonts/${fontId}`);
      await refresh();
    },
    save: async (fontId: string) => {
      await app.rest.put(`/@me/fonts/saved/${fontId}`);
      await refresh();
    },
    unsave: async (fontId: string) => {
      await app.rest.delete(`/@me/fonts/saved/${fontId}`);
      await refresh();
    }
  };
}
