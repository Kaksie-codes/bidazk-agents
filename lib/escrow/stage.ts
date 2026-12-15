import type { OrderStatus } from "./orders";

// Where an accepted offer is in its life, for the progress bar on the order
// page and the one-line summary on the request page. Plain module: no
// server-only imports, so client and server code can both use it.

export const ORDER_STEPS = ["Offer accepted", "Pay into escrow", "Shop delivers", "You check it", "Shop gets paid"] as const;

export type Stage = {
  /** Index into ORDER_STEPS of the step happening now. ORDER_STEPS.length means finished. */
  step: number;
  /** Short status, e.g. for a pill. */
  label: string;
  /** Finished, whichever way it ended. */
  done: boolean;
  /** Something needs attention (a dispute, a missed deadline is shown by DealSteps itself). */
  warn: boolean;
};

/** `status` is null when the offer is accepted but nothing has been paid yet. */
export function orderStage(status: OrderStatus | null): Stage {
  switch (status) {
    case null:
    case "paying":
      return { step: 1, label: "Waiting for payment", done: false, warn: false };
    case "funded":
      return { step: 2, label: "Paid · waiting for delivery", done: false, warn: false };
    case "delivered":
      return { step: 3, label: "Delivered · check it", done: false, warn: false };
    case "disputed":
      return { step: 3, label: "Problem reported", done: false, warn: true };
    case "released":
      return { step: ORDER_STEPS.length, label: "Complete", done: true, warn: false };
    case "resolved":
      return { step: ORDER_STEPS.length, label: "Settled by the referee", done: true, warn: false };
    case "refunded":
      return { step: ORDER_STEPS.length, label: "Refunded", done: true, warn: false };
    case "cancelled":
      return { step: ORDER_STEPS.length, label: "Cancelled · refunded", done: true, warn: false };
  }
}

export const orderHref = (requestId: string) => `/buyer/requests/${requestId}/order`;
