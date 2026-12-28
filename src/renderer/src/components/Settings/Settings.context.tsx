import { useModalItem } from "@contexts/ModalItem.context";
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import type {
  SettingsAddressAliases,
  SettingsCategory,
  SettingsLocation,
  SettingsScrollRequest
} from "./Settings.types";
import { isStackedPage, resolveSettingsLocation } from "./Settings.utils";
import {
  SettingsDraftsContext,
  useSettingsDraftsState
} from "./SettingsDrafts.context";

interface SettingsContextProps {
  categories: SettingsCategory[];
  location: SettingsLocation | null;
  navigate: (address: string) => void;
  scrollRequest: SettingsScrollRequest | null;
  trackSubcategory: (id: string) => void;
  leave: (proceed: () => void) => void;
  navOpen: boolean;
  setNavOpen: (open: boolean) => void;
}

interface SettingsProviderProps extends PropsWithChildren {
  categories: SettingsCategory[];
  initialAddress?: string;
  aliases?: SettingsAddressAliases;
}

const getScrollRequest = (
  location: SettingsLocation | null
): SettingsScrollRequest | null =>
  location?.subcategory && isStackedPage(location.page)
    ? { id: location.subcategory.id }
    : null;

const SettingsContext = createContext<SettingsContextProps | null>(null);

export const SettingsProvider = ({
  categories,
  initialAddress,
  aliases,
  children
}: SettingsProviderProps) => {
  const { setCloseGuard } = useModalItem();
  const [address, setAddress] = useState(initialAddress);
  const [scrollRequest, setScrollRequest] = useState(() =>
    getScrollRequest(
      resolveSettingsLocation(categories, initialAddress, aliases)
    )
  );
  const [navOpen, setNavOpen] = useState(false);
  const draftsState = useSettingsDraftsState();
  const { isDirty, leave } = draftsState;

  useEffect(() => {
    if (!isDirty) return;
    setCloseGuard(leave);
    return () => setCloseGuard(null);
  }, [isDirty, leave, setCloseGuard]);

  const location = useMemo(
    () => resolveSettingsLocation(categories, address, aliases),
    [categories, address, aliases]
  );

  const pageId = location?.page.id;

  const trackSubcategory = useCallback(
    (id: string) => setAddress(`${pageId}/${id}`),
    [pageId]
  );

  const value = useMemo(
    () => ({
      categories,
      location,
      navigate: (nextAddress: string) => {
        const next = resolveSettingsLocation(categories, nextAddress, aliases);
        const staysOnPage = next?.page.id === location?.page.id;
        const staysHere =
          staysOnPage && next?.subcategory?.id === location?.subcategory?.id;
        const keepsDrafts =
          staysHere || (staysOnPage && !!next && isStackedPage(next.page));

        const proceed = () => {
          setAddress(nextAddress);
          setScrollRequest(getScrollRequest(next));
          setNavOpen(false);
        };

        if (keepsDrafts) proceed();
        else leave(proceed);
      },
      scrollRequest,
      trackSubcategory,
      leave,
      navOpen,
      setNavOpen
    }),
    [
      categories,
      location,
      aliases,
      scrollRequest,
      trackSubcategory,
      leave,
      navOpen
    ]
  );

  return (
    <SettingsContext.Provider value={value}>
      <SettingsDraftsContext value={draftsState}>
        {children}
      </SettingsDraftsContext>
    </SettingsContext.Provider>
  );
};

export function useSettings() {
  const settings = useContext(SettingsContext);
  if (!settings)
    throw new Error("useSettings must be used within a SettingsProvider");

  return settings;
}
