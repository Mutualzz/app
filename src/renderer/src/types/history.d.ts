import "@tanstack/history";

declare module "@tanstack/history" {
  interface HistoryState {
    profilePreview?: boolean;
  }
}
