import { ProfileLeaveConfirm } from "@components/Profile/editor/ProfileLeaveConfirm";
import { useModal } from "@contexts/Modal.context";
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
  SettingsDraft,
  SettingsLocation,
  SettingsScrollRequest
} from "./Settings.types";
import { isStackedPage, resolveSettingsLocation } from "./Settings.utils";

interface SettingsContextProps {
  categories: SettingsCategory[];
  location: SettingsLocation | null;
  navigate: (address: string) => void;
  scrollRequest: SettingsScrollRequest | null;
  trackSubcategory: (id: string) => void;
  leave: (proceed: () => void) => void;
  drafts: SettingsDraft[];
  setDraft: (id: string, draft: SettingsDraft | null) => void;
  navOpen: boolean;
  setNavOpen: (open: boolean) => void;
}

interface SettingsProviderProps extends PropsWithChildren {
  categories: SettingsCategory[];
  initialAddress?: string;
  aliases?: SettingsAddressAliases;
}

const LEAVE_MODAL_ID = "settings-leave";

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
  const { openModal } = useModal();
  const { setCloseGuard } = useModalItem();
  const [address, setAddress] = useState(initialAddress);
  const [scrollRequest, setScrollRequest] = useState(() =>
    getScrollRequest(
      resolveSettingsLocation(categories, initialAddress, aliases)
    )
  );
  const [navOpen, setNavOpen] = useState(false);
  const [draftsById, setDraftsById] = useState<Record<string, SettingsDraft>>(
    {}
  );

  const drafts = useMemo(() => Object.values(draftsById), [draftsById]);
  const isDirty = drafts.length > 0;

  const setDraft = useCallback((id: string, draft: SettingsDraft | null) => {
    setDraftsById((previous) => {
      const { [id]: _removed, ...others } = previous;
      return draft ? { ...others, [id]: draft } : others;
    });
  }, []);

  const leave = useCallback(
    (proceed: () => void) => {
      if (!isDirty) {
        proceed();
        return;
      }

      openModal(LEAVE_MODAL_ID, <ProfileLeaveConfirm onConfirm={proceed} />);
    },
    [isDirty, openModal]
  );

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
      drafts,
      setDraft,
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
      drafts,
      setDraft,
      navOpen
    ]
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings() {
  const settings = useContext(SettingsContext);
  if (!settings)
    throw new Error("useSettings must be used within a SettingsProvider");

  return settings;
}
