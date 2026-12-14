import type { TFunction } from "i18next";

const actionLabelKeys: Record<string, string> = {
  "user.disable": "auditActions.disabledAccount",
  "user.enable": "auditActions.enabledAccount",
  "user.delete": "auditActions.softDeletedAccount",
  "user.hard_delete": "auditActions.hardDeletedAccount",
  "user.force_logout": "auditActions.forcedLogout",
  "user.session_revoke": "auditActions.revokedSession",
  "user.profile_update": "auditActions.updatedProfile",
  "user.warn": "auditActions.warnedUser",
  "user.restrict": "auditActions.restrictedUser",
  "user.restrict_lift": "auditActions.liftedRestriction",
  "space.delete": "auditActions.shutDownSpace",
  "space.lockdown": "auditActions.lockedDownSpace",
  "space.lockdown_lift": "auditActions.liftedSpaceLockdown",
  "space.vanity_update": "auditActions.changedSpaceVanity",
  "space.application_reject": "auditActions.rejectedApplication",
  "child_safety.purge": "auditActions.purgedQuarantine",
  "child_safety.legal_hold": "auditActions.placedLegalHold",
  "child_safety.legal_hold_clear": "auditActions.clearedLegalHold",
  "child_safety.retry": "auditActions.retriedReport",
  "child_safety.link_signal_review": "auditActions.reviewedLinkSignal"
};

export const describeStaffAction = (
  action: string,
  t: TFunction<"staff">
): string => {
  if (actionLabelKeys[action]) return t(actionLabelKeys[action]);

  const flagMatch = action.match(/^user\.flag\.(.+)\.(grant|revoke)$/);
  if (flagMatch) {
    const [, flag, verb] = flagMatch;
    return verb === "grant"
      ? t("auditActions.grantedFlag", { flag })
      : t("auditActions.revokedFlag", { flag });
  }

  const spaceFlagMatch = action.match(/^space\.flag\.(.+)\.(grant|revoke)$/);
  if (spaceFlagMatch) {
    const [, flag, verb] = spaceFlagMatch;
    return verb === "grant"
      ? t("auditActions.grantedSpaceFlag", { flag })
      : t("auditActions.revokedSpaceFlag", { flag });
  }

  const nsfwMatch = action.match(/^nsfw\.(.+)\.(mark|unmark)$/);
  if (nsfwMatch) {
    const [, type, verb] = nsfwMatch;
    return verb === "mark"
      ? t("auditActions.markedNsfw", { type })
      : t("auditActions.unmarkedNsfw", { type });
  }

  const removedMediaMatch = action.match(/^content\.remove_media\.(.+)$/);
  if (removedMediaMatch)
    return t("auditActions.removedMedia", { type: removedMediaMatch[1] });

  const takedownMatch = action.match(/^content\.takedown\.(.+)$/);
  if (takedownMatch)
    return t("auditActions.tookDownContent", { type: takedownMatch[1] });

  return action;
};
