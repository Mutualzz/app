import { AppCrashFallback } from "@components/ErrorBoundary/AppCrashFallback";
import { getAppStore } from "@hooks/useStores";
import { Logger } from "@mutualzz/logger";
import {
  createBrowserHistory,
  createHashHistory,
  createRouter as createTanStackRouter,
  parseSearchWith,
  stringifySearchWith
} from "@tanstack/react-router";
import { isElectron } from "@utils/index";

import { routeTree } from "./routeTree.gen";

const errorLogger = new Logger({ tag: "ErrorBoundary" });

const parseSearchValue = (value: string) => {
  const parsed = JSON.parse(value);
  if (typeof parsed === "number" && String(parsed) !== value)
    throw new RangeError("Number would lose digits");
  return parsed;
};

export function createRouter() {
  const app = getAppStore();

  return createTanStackRouter({
    routeTree,
    history: isElectron ? createHashHistory() : createBrowserHistory(),
    parseSearch: parseSearchWith(parseSearchValue),
    stringifySearch: stringifySearchWith(JSON.stringify, parseSearchValue),
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    scrollRestoration: true,
    context: { queryClient: app.queryClient },
    defaultErrorComponent: AppCrashFallback,
    defaultOnCatch: (error, errorInfo) => {
      errorLogger.error("Uncaught render error", error, errorInfo);
    }
  });
}
