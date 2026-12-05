import { observable, runInAction } from "mobx";

const nudgePending = observable.box(false);

export const isProfileNudgePending = () => nudgePending.get();

export const setProfileNudgePending = (pending: boolean) =>
  runInAction(() => nudgePending.set(pending));
