import type { Snowflake } from "@mutualzz/types";
import { createContext } from "react";

export const WhatsNewTargetContext = createContext<Snowflake | undefined>(
  undefined
);
