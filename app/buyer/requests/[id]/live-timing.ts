// Live bidding timings, shared by the server page and the client poller.
// (A constant exported from a "use client" file reaches server code as a
// client reference, not a value, so these live in a plain module.)

/** Background agents can't outlive the route's 60 s maxDuration, so no
    offer can land later than this after the ask. */
export const HARD_LIMIT_MS = 60_000;
/** The live "Asking shops near you…" phase lasts at most this long. */
export const ASKING_MAX_MS = 40_000;

export type LivePhase = "asking" | "trailing" | "idle";
