import { useEffect, useState } from "react";

export const ANY_FLAG = "any";

export type StaffLookupType = "users" | "spaces";

export interface StaffLookupFilter {
  query: string;
  flag: string;
}

export const emptyStaffLookupFilter: StaffLookupFilter = {
  query: "",
  flag: ANY_FLAG
};

const DEBOUNCE_MS = 400;

export const useDebouncedQuery = (query: string) => {
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [query]);

  return debouncedQuery.trim();
};
