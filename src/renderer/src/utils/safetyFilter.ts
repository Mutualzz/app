import { HttpException } from "@mutualzz/types";
import { toast } from "react-toastify";

const SAFETY_FILTER_CODES = {
  SAFETY_BLOCKED: "blocked",
  SAFETY_REVIEW: "review",
  SAFETY_UNAVAILABLE: "unavailable"
} as const;

export type SafetyFilterOutcome =
  (typeof SAFETY_FILTER_CODES)[keyof typeof SAFETY_FILTER_CODES];

export class SafetyFilterError extends HttpException {
  readonly outcome: SafetyFilterOutcome;

  constructor(status: number, message: string, outcome: SafetyFilterOutcome) {
    super(status, message);
    this.outcome = outcome;
  }
}

export const safetyFilterOutcome = (
  code: unknown
): SafetyFilterOutcome | null =>
  typeof code === "string" && code in SAFETY_FILTER_CODES
    ? SAFETY_FILTER_CODES[code as keyof typeof SAFETY_FILTER_CODES]
    : null;

export const isSafetyFilterError = (
  error: unknown
): error is SafetyFilterError => error instanceof SafetyFilterError;

export const showSafetyFilterToast = (
  outcome: SafetyFilterOutcome,
  message: string
) => {
  const options = { toastId: `safety-filter-${outcome}` };
  if (outcome === "review") toast.info(message, options);
  else if (outcome === "unavailable") toast.warning(message, options);
  else toast.error(message, options);
};
