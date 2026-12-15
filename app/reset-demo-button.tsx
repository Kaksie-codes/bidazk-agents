"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { resetDemoData } from "./demo-actions";
import styles from "./account-bar.module.css";

export function ResetDemoButton({ className }: { className?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={className ?? styles.reset}
      disabled={pending}
      title="Restore the 12 sample shops and clear all requests and offers"
      onClick={() => {
        if (!confirm("Reset the demo? All requests and offers are cleared and the 12 shops are restored.")) return;
        start(async () => {
          const r = await resetDemoData();
          if (!r.ok) alert(r.message);
          router.refresh();
        });
      }}
    >
      {pending ? "Resetting…" : "Reset demo"}
    </button>
  );
}
