"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Re-renders the page from the server every few seconds while it is visible,
 * so a step the shop takes (marking it delivered, cancelling) shows up here
 * without a reload. One refresh at a time: the next is only scheduled once
 * the last has finished, since overlapping refreshes get dropped by the router.
 */
export function AutoRefresh({ everyMs }: { everyMs: number }) {
  const router = useRouter();
  const [refreshing, start] = useTransition();
  // Bumped every round, so the timer is set again even when nothing re-rendered
  // (a hidden tab skips the refresh).
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (refreshing) return;
    const id = setTimeout(() => {
      if (document.visibilityState === "visible") start(() => router.refresh());
      setRound((n) => n + 1);
    }, everyMs);
    return () => clearTimeout(id);
  }, [refreshing, round, everyMs, router]);

  return null;
}
