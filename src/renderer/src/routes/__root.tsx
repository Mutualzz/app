import "../styles/fonts";
import i18n from "../i18n";

import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { useAppStore } from "@hooks/useStores";
import { Logger } from "@mutualzz/logger";
import { GatewayCloseCodes, type APIPrivateUser } from "@mutualzz/types";
import { CssBaseline, Stack } from "@mutualzz/ui-web";
import { GatewayStatus } from "@stores/Gateway.store";
import {
  createRootRoute,
  Outlet,
  useNavigate,
  useRouterState
} from "@tanstack/react-router";
import { isGatewayFreePage } from "@utils/gatewayFreePages";
import { isElectron } from "@utils/index";
import { returnToDiscordImport } from "@utils/discordImportReturn";
import dayjs from "dayjs";
import calendar from "dayjs/plugin/calendar";
import duration from "dayjs/plugin/duration";
import relativeTime from "dayjs/plugin/relativeTime";
import { reaction } from "mobx";
import { observer } from "mobx-react-lite";
import {
  type PropsWithChildren,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from "react";

import { AppCrashFallback } from "@components/ErrorBoundary/AppCrashFallback";
import { DesktopShell } from "@components/Desktop/DesktopShell";
import { InjectGlobal } from "@components/InjectGlobal";
import Loader from "@components/Loader/Loader";
import WindowTitleBar from "@components/WindowTitleBar";
import { AppTheme } from "@contexts/AppTheme.context";
import { DesktopShellProvider } from "@contexts/DesktopShell.context";
import { ModalProvider } from "@contexts/Modal.context";
import { calendarStrings } from "@mutualzz/client";
import { NavigationTracker } from "@components/NavigationTracker";
import { AppHotkeys } from "@components/AppHotkeys";
import { GlobalKeyboardShortcuts } from "@components/GlobalKeyboardShortcuts";
import { LiveAnnouncer } from "@components/LiveAnnouncer";
import { ContextMenuProvider } from "@contexts/ContextMenu.context";
import { WindowTitleBarProvider } from "@contexts/WindowTitleBar.context";
import { IncomingCallCard } from "@components/Call/IncomingCallCard";
import { FloatingCallPlayer } from "@components/Call/player/FloatingCallPlayer";
import { ModalRoot } from "@components/Modals/ModalRoot";
import { SettingsReturnHandler } from "@components/UserSettings/SettingsReturnHandler";
import { ChangelogPrompt } from "@components/Changelog/ChangelogPrompt";
import { ScreenSharePicker } from "@components/Voice/ScreenSharePicker";
import { seo } from "@seo";
import { QueryClientProvider } from "@tanstack/react-query";
import { HotkeysProvider } from "@tanstack/react-hotkeys";
import { ToastHost } from "@components/Toast/ToastHost";
import { toast } from "react-toastify";
import type { DiscordOAuthExchangeResult } from "@mutualzz/client";
import { readConnectionCallback } from "@utils/connectionCallback";
import { rememberOAuthVerifier, takeOAuthVerifier } from "@utils/oauthVerifier";
import { UpdateRequiredScreen } from "@components/UpdateRequired/UpdateRequiredScreen";
import { OverlayBridge } from "@components/OverlayBridge";
import { AppLeavePrompt } from "@components/AppLeavePrompt";
import { BotModalPrompt } from "@components/MessageComponents/BotModalPrompt";
import { ProductTourPrompt } from "@components/Tour/ProductTourPrompt";

dayjs.extend(relativeTime);
dayjs.extend(calendar, calendarStrings);
dayjs.extend(duration);

export const Route = createRootRoute({
  component: observer(RootComponent),
  errorComponent: AppCrashFallback,
  head: () => ({
    meta: [...seo()],
    links: [
      { rel: "manifest", href: "/manifest.json" },
      { rel: "icon", href: "/favicon.ico" }
    ]
  })
});

function Providers({ children }: PropsWithChildren) {
  const emotionCache = createCache({ key: "mz" });

  return <CacheProvider value={emotionCache}>{children}</CacheProvider>;
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Providers>
      <div
        style={{
          height: "100dvh",
          margin: 0,
          padding: 0,
          width: "100%",
          overflow: "hidden"
        }}
      >
        {children}
      </div>
    </Providers>
  );
}

const logger = new Logger({ tag: "App" });

function RootComponent() {
  const navigate = useNavigate();
  const app = useAppStore();
  const [titleBarHeight, setTitleBarHeight] = useState(0);
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const isGatewayFree = isGatewayFreePage(pathname);
  const isStatusPage = pathname === "/status";

  useEffect(() => {
    if (!isGatewayFree) app.allowGateway();
  }, [app, isGatewayFree]);

  useEffect(() => {
    app.loadSettings();

    const onUnauthorized = () => {
      if (!app.token) return;
      void app.logout();
    };
    app.rest.on("unauthorized", onUnauthorized);

    const dispose = reaction(
      () => (app.gatewayAllowed ? app.token : null),
      (value) => {
        if (value) {
          app.rest.setToken(value);
          if (app.gateway.readyState === GatewayStatus.CLOSED) {
            app.setGatewayReady(false);
            void app.gateway.connect().catch((error) => {
              logger.error("Gateway connect failed", error);
              app.gateway.startReconnect();
            });
          } else {
            logger.debug("Gateway connect called but socket is not closed");
          }
        } else {
          logger.debug("user no longer authenticated");

          if (app.gateway.readyState === WebSocket.OPEN) {
            app.gateway.disconnect(
              GatewayCloseCodes.NotAuthenticated,
              "user is no longer authenticated"
            );
          }
        }
      },
      { fireImmediately: true }
    );

    logger.debug("Loading complete");

    return () => {
      app.rest.off("unauthorized", onUnauthorized);
      dispose();
    };
  }, []);

  const wasAutoIdled = useRef(false);
  useEffect(() => {
    if (!isElectron || !window.api) return;

    // Push the stored threshold to the main process on mount
    const storedMs = app.settings?.idleThresholdMs ?? 5 * 60_000;
    window.api.idle.setThreshold(storedMs);

    const unsubscribe = window.api.idle.onIdleChange((state) => {
      const userId = app.account?.id;
      if (!userId) return;

      const currentStatus = app.presence.get(userId)?.status ?? "online";

      if ((state === "idle" || state === "locked") && !wasAutoIdled.current) {
        if (currentStatus === "online") {
          wasAutoIdled.current = true;
          app.gateway.setStatus("idle");
        }
      } else if (state === "active" && wasAutoIdled.current) {
        wasAutoIdled.current = false;
        app.gateway.setStatus("online");
      }
    });

    return unsubscribe;
  }, [app.account?.id, app.settings?.idleThresholdMs]);

  useEffect(() => {
    if (!isElectron || !window.api) return;

    const handleDeepLink = async (urlStr: string) => {
      logger.debug("Deep link received:", urlStr);

      try {
        const url = new URL(urlStr);
        if (url.hostname === "invite") {
          const code = url.pathname.replace(/^\/+/, "");

          await navigate({
            to: "/invite/$code",
            replace: true,
            params: { code },
            search: {
              deepLink: true
            }
          });
        } else if (url.hostname === "auth") {
          const authPath = url.pathname.replace(/^\/+/, "");

          if (authPath === "discord") {
            const code = url.searchParams.get("code");
            const state = url.searchParams.get("state");
            const verifier = state ? takeOAuthVerifier(state) : undefined;
            if (!state || !verifier) return;

            const deniedReason = url.searchParams.get("error");
            if (deniedReason === "access_denied") {
              toast.info(i18n.t("settings:discordAuth.cancelled"), {
                toastId: "discord-auth-cancelled"
              });
              return;
            }
            if (deniedReason || !code) {
              toast.error(i18n.t("settings:discordAuth.error"), {
                toastId: "discord-auth-error"
              });
              return;
            }

            const result = await app.rest
              .post<DiscordOAuthExchangeResult>("auth/discord/exchange", {
                code,
                state,
                verifier
              })
              .catch((exchangeError: unknown) => {
                logger.error("Discord exchange failed", exchangeError);
                return exchangeError as { status?: number };
              });

            if (!("result" in result)) {
              toast.error(
                result.status === 409
                  ? i18n.t("settings:discordAuth.alreadyLinked")
                  : i18n.t("settings:discordAuth.error"),
                { toastId: "discord-auth-error" }
              );
            } else if (result.result === "token") {
              app.setToken(result.token);
              await navigate({ to: "/app", replace: true });
            } else if (result.result === "pending") {
              rememberOAuthVerifier(result.pendingId, verifier);
              await navigate({
                to: "/register/discord",
                replace: true,
                search: { pending: result.pendingId }
              });
            } else if (result.result === "linked") {
              sessionStorage.setItem("settings-return", "connections");
              const user = await app.rest.get<APIPrivateUser>("/@me");
              app.setUser(user);
              void app.profiles.resolve(user.id, true);
              window.dispatchEvent(new Event("settings-return"));
            } else if (result.result === "import") {
              returnToDiscordImport(result.guildId);
            } else {
              const errorKeys: Record<string, string> = {
                email_exists: "settings:discordAuth.emailExists",
                import_no_guild: "settings:discordAuth.importNoGuild"
              };
              toast.error(
                i18n.t(errorKeys[result.error] ?? "settings:discordAuth.error"),
                { toastId: "discord-auth-error" }
              );
            }
          }
        } else if (url.hostname === "connections") {
          const callback = readConnectionCallback(url.searchParams);
          const verifier = takeOAuthVerifier(callback.state);
          if (!verifier) return;

          try {
            await app.rest.post("oauth/connections/complete", {
              state: callback.state,
              code: callback.code,
              iss: callback.iss,
              openid: callback.openid,
              verifier
            });
          } catch (completeError) {
            logger.error("Connection failed", completeError);
            toast.error(i18n.t("settings:connections.connectError"), {
              toastId: "connections-error"
            });
            return;
          }

          await app.queryClient.invalidateQueries({
            queryKey: ["user-connections"]
          });
          toast.success(i18n.t("settings:connections.accountConnectedToast"), {
            toastId: "connections-connected"
          });
        }
      } catch (err) {
        logger.error("Failed to handle deep link", err);
      }
    };

    const unsubscribe = window.api.events.onDeepLink(handleDeepLink);

    void window.api.app.getStartupDeepLink().then((url) => {
      if (url) void handleDeepLink(url);
    });

    return unsubscribe;
  }, [navigate, app]);

  const page = (
    <Stack
      direction="column"
      height="100%"
      width="100%"
      flex={1}
      minHeight={0}
      css={{
        paddingTop: titleBarHeight
      }}
    >
      <Stack width="100%" flex={1} minHeight={0} overflow="hidden">
        <Outlet />
      </Stack>
    </Stack>
  );

  const skipsLoader = isStatusPage || (isGatewayFree && !app.isAppLoading);

  const reducedMotion = app.settings?.reducedMotion ?? false;
  const highContrast = app.settings?.highContrast ?? false;

  useEffect(() => {
    const rootElement = document.documentElement;
    rootElement.toggleAttribute("data-reduced-motion", reducedMotion);
    rootElement.toggleAttribute("data-high-contrast", highContrast);
  }, [reducedMotion, highContrast]);

  return (
    <QueryClientProvider client={app.queryClient}>
      <HotkeysProvider>
        <RootDocument>
          <AppTheme>
            <ModalProvider>
              <CssBaseline adaptiveScrollbar />
              <DesktopShellProvider>
                <WindowTitleBarProvider>
                  <WindowTitleBar onHeightChange={setTitleBarHeight} />
                  <DesktopShell>
                    <ContextMenuProvider>
                      <InjectGlobal />
                      {app.updateRequired ? (
                        <UpdateRequiredScreen />
                      ) : (
                        <>
                          <ModalRoot />
                          <ToastHost />
                          <SettingsReturnHandler />
                          <IncomingCallCard />
                          <FloatingCallPlayer />
                          <ChangelogPrompt />
                          <ProductTourPrompt />
                          <AppLeavePrompt />
                          <BotModalPrompt />
                          <ScreenSharePicker />
                          <NavigationTracker />
                          <AppHotkeys />
                          <GlobalKeyboardShortcuts />
                          <OverlayBridge />
                          <LiveAnnouncer />
                          {skipsLoader ? page : <Loader>{page}</Loader>}
                        </>
                      )}
                    </ContextMenuProvider>
                  </DesktopShell>
                </WindowTitleBarProvider>
              </DesktopShellProvider>
            </ModalProvider>
          </AppTheme>
        </RootDocument>
      </HotkeysProvider>
    </QueryClientProvider>
  );
}
