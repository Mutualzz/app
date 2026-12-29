import type { Snowflake } from "@mutualzz/types";
import { createContext, useContext } from "react";

export const MarkdownSpaceContext = createContext<Snowflake | null | undefined>(
  undefined
);

export const MarkdownChannelContext = createContext<
  Snowflake | null | undefined
>(undefined);

export const useMarkdownSpaceId = () => useContext(MarkdownSpaceContext);

export const useMarkdownChannelId = () => useContext(MarkdownChannelContext);
