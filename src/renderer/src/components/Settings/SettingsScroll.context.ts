import { createContext, useContext } from "react";

export const SettingsScrollContext = createContext<HTMLElement | null>(null);

export const useSettingsScrollParent = () => useContext(SettingsScrollContext);
