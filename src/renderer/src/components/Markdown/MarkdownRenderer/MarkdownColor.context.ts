import { createContext, useContext } from "react";

export const MarkdownColorContext = createContext<string | null>(null);

export const useMarkdownColor = () => useContext(MarkdownColorContext);
