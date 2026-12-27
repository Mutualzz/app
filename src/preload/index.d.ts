import type {
  OverlayAction,
  OverlayChatSnapshot,
  OverlayLabels,
  OverlayThemeSnapshot,
  OverlayToast,
  OverlayVoiceSnapshot,
  OverlayWindowSettings
} from "../renderer/src/overlay/types";

export interface MutualzzAPI {
  app: {
    getVersion(): Promise<string>;
    getName(): Promise<string>;
    isPackaged(): Promise<boolean>;
    relaunch(): Promise<void>;
    getStartupDeepLink(): Promise<string | null>;
  };
  system: {
    getOsInfo(): Promise<{
      platform: string;
      type: string;
      arch: string;
      locale: string;
      family?: string;
    }>;
    listProcesses(filterExes?: string[]): Promise<
      {
        name: string;
        pid: number;
        title?: string;
        commandLine?: string;
        path?: string;
      }[]
    >;
    getCachedProcesses(filterExes?: string[]): Promise<
      {
        name: string;
        pid: number;
        title?: string;
        commandLine?: string;
        path?: string;
      }[]
    >;
    refreshProcesses(): Promise<
      {
        name: string;
        pid: number;
        title?: string;
        commandLine?: string;
        path?: string;
      }[]
    >;
  };
  presence: {
    getRpcActivities(): Promise<
      {
        type: "playing" | "listening";
        name: string;
        applicationId?: string;
        details?: string;
        state?: string;
        timestamps?: { start?: number; end?: number };
      }[]
    >;
    onRpcUpdated(callback: () => void): () => void;
    getMedia(): Promise<{
      trackKey: string;
      sourceAppId: string;
      title: string;
      artist: string;
      album: string;
      positionMs: number;
      durationMs: number;
      isPlaying: boolean;
      startedAt: number | null;
    } | null>;
    getMediaThumbnail(): Promise<{
      trackKey: string;
      bytes: Uint8Array;
    } | null>;
    onMediaUpdated(callback: () => void): () => void;
  };
  badge: {
    set(count: number, color?: string): void;
  };
  shell: {
    openExternal(url: string): Promise<void>;
  };
  codec: {
    etfEncode(payload: any): Promise<number[]>;
    etfDecode(payload: number[]): Promise<any>;
  };
  clipboard: {
    write(text: string): Promise<void>;
    read(): Promise<string>;
  };
  desktop: {
    setAutostart(enabled: boolean): Promise<void>;
    getAutostart(): Promise<boolean>;
    usesSystemCapturePicker: boolean;
    listCaptureSources(): Promise<
      {
        id: string;
        name: string;
        thumbnail: string;
        appIcon: string | null;
      }[]
    >;
    getScreenCaptureAccess(): Promise<
      "not-determined" | "granted" | "denied" | "restricted" | "unknown"
    >;
    openScreenCaptureSettings(): Promise<void>;
  };
  theme: {
    updateIcons(dataUrl: string): Promise<void>;
    readIcon(relativePath: string): Promise<string | null>;
  };
  storage: {
    getToken(): Promise<string | null>;
    setToken(token: string): Promise<void>;
    deleteToken(): Promise<void>;
  };
  window: {
    minimize(): Promise<void>;
    maximize(): Promise<void>;
    close(): Promise<void>;
    isMaximized(): Promise<boolean>;
    focus(): Promise<void>;
    confirmLeave(): Promise<void>;
    onLeaveBlocked(callback: () => void): () => void;
    setBackgroundColor(color: string): void;
  };
  contextMenu: {
    replaceMisspelling(word: string): Promise<void>;
    addToDictionary(word: string): Promise<void>;
  };
  spellcheck: {
    setEnabled(enabled: boolean): Promise<void>;
  };
  updater: {
    getVersion(): Promise<string>;
    getPlatform(): Promise<string>;
    getLinuxPackage(): Promise<"appimage" | "debian" | "rpm" | "pacman">;
    getElectronVersion(): Promise<string | null>;
    getUpdaterVersion(): Promise<string | null>;
    getSavePath(version: string, url: string): Promise<string>;
    download(
      url: string,
      savePath: string,
      sha256: string
    ): Promise<{ path: string }>;
    restartForUpdate(
      updatePath: string,
      version: string,
      electronVersion?: string,
      updaterVersion?: string
    ): Promise<void>;
  };
  runtime: {
    getInfo(): Promise<{
      current: "electron";
      active: "electron" | "rust";
      canSwitch: boolean;
      reason:
        | "unpackaged"
        | "updater-missing"
        | "updater-too-old"
        | "no-rust-build"
        | "missing-libraries"
        | null;
      missingLinuxLibraries: string[];
      linuxInstall:
        | { kind: "automatic"; packages: string[]; command: string }
        | { kind: "manual"; packages: string[]; command: string | null }
        | null;
    }>;
    installLinuxLibraries(): Promise<{
      status: "installed" | "cancelled" | "manual" | "failed";
      info: Awaited<ReturnType<MutualzzAPI["runtime"]["getInfo"]>>;
    }>;
    switch(
      target: "rust",
      handoffValues: Record<string, unknown>
    ): Promise<void>;
    takeHandoff(): Promise<Record<string, unknown> | null>;
  };
  idle: {
    setThreshold(ms: number): void;
    onIdleChange(
      callback: (state: "active" | "idle" | "locked" | "unknown") => void
    ): () => void;
  };
  pushToTalk: {
    watch(code: string | null): void;
    onGlobalStateChange(callback: (pressed: boolean) => void): () => void;
  };
  overlay: {
    isSupported: boolean;
    sendSettings(settings: OverlayWindowSettings): void;
    resetPositions(): void;
    sendGames(processIds: number[]): void;
    sendVoice(snapshot: OverlayVoiceSnapshot): void;
    sendToast(toast: OverlayToast): void;
    sendChat(snapshot: OverlayChatSnapshot): void;
    sendTheme(snapshot: OverlayThemeSnapshot): void;
    sendLabels(labels: OverlayLabels): void;
    onAction(callback: (action: OverlayAction) => void): () => void;
  };
  globalShortcuts: {
    set(bindings: Record<string, string>): Promise<string[]>;
    onTriggered(callback: (id: string) => void): () => void;
  };
  events: {
    onDeepLink(callback: (url: string) => void): () => void;
    onContextMenuEditable(
      callback: (params: {
        x: number;
        y: number;
        isEditable: boolean;
        selectionText: string;
        canCut: boolean;
        canCopy: boolean;
        canPaste: boolean;
        misspelledWord: string;
        dictionarySuggestions: string[];
      }) => void
    ): () => void;
    onUpdaterChecking(callback: () => void): () => void;
    onUpdaterAvailable(callback: (info: any) => void): () => void;
    onUpdaterDownloading(callback: () => void): () => void;
    onUpdaterProgress(callback: (progress: any) => void): () => void;
    onUpdaterDownloaded(callback: () => void): () => void;
    onUpdaterNotAvailable(callback: () => void): () => void;
    onUpdaterError(callback: (error: string) => void): () => void;
    onUpdaterDownloadProgress(
      callback: (data: {
        percent: number;
        downloaded: number;
        total: number;
        bytesPerSecond?: number;
      }) => void
    ): () => void;
  };
}

declare global {
  interface Window {
    api: MutualzzAPI;
  }
}
