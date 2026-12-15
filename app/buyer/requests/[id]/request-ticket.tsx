"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { naira } from "@/lib/bidding/price";
import { needsReask } from "@/lib/bidding/reask";
import { updateRequest } from "../../actions";
import ui from "../../../app-ui.module.css";
import styles from "./offers.module.css";
import { useLive } from "./live-offers";

const EASE = [0.22, 1, 0.36, 1] as const;

type Request = {
  id: string;
  rawInput: string | null;
  item: string;
  details: string | null;
  quantity: number;
  budgetKobo: number | null;
  area: string | null;
};

/** The request as a ticket: what the buyer said, what we understood, and,
    while it is open, a way to change it. */
export function RequestTicket({ request, open, offers }: { request: Request; open: boolean; offers: number }) {
  // false, or which field to start in. The form mounts after the summary
  // animates out, so the field is focused with autoFocus on mount.
  const [editing, setEditing] = useState<false | "item" | "budget">(false);

  const facts = [
    request.details,
    request.quantity > 1 ? `${request.quantity} needed` : null,
    request.budgetKobo ? `Budget ${naira(request.budgetKobo)}` : null,
    request.area,
  ].filter((f): f is string => Boolean(f));


  return (
    <div className={styles.ticket}>
      {request.rawInput && (
        <figure className={styles.said}>
          <figcaption className={styles.saidLabel}>You said</figcaption>
          <blockquote className={styles.quote}>{request.rawInput}</blockquote>
        </figure>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {editing ? (
          <motion.div
            key="edit"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            <EditForm request={request} offers={offers} focus={editing} onDone={() => setEditing(false)} />
          </motion.div>
        ) : (
          <motion.div
            key="view"
            className={styles.ticketFoot}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <ul className={styles.facts} aria-label="What we understood">
              {facts.map((f) => (
                <li key={f} className={styles.fact}>
                  {f}
                </li>
              ))}
              {!request.budgetKobo &&
                (open ? (
                  <li>
                    <button type="button" className={`${styles.fact} ${styles.factAdd}`} onClick={() => setEditing("budget")}>
                      + Add a budget
                    </button>
                  </li>
                ) : (
                  <li className={styles.fact}>No budget given</li>
                ))}
            </ul>
            {open && (
              <button type="button" className={styles.editBtn} onClick={() => setEditing("item")}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M15.2 3.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L9.5 19.5 4 20l.5-5.5L15.2 3.8zM6.4 15.3l-.2 2.5 2.5-.2 8.6-8.6-2.3-2.3-8.6 8.6z"
                    fill="currentColor"
                    fillRule="evenodd"
                  />
                </svg>
                Edit
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EditForm({
  request,
  offers,
  focus,
  onDone,
}: {
  request: Request;
  offers: number;
  focus: "item" | "budget";
  onDone: () => void;
}) {
  const [item, setItem] = useState(request.item);
  const [details, setDetails] = useState(request.details ?? "");
  const [quantity, setQuantity] = useState(String(request.quantity));
  const [budget, setBudget] = useState(request.budgetKobo ? String(request.budgetKobo / 100) : "");
  const [area, setArea] = useState(request.area ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const live = useLive();

  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  const budgetNaira = Number(budget.replace(/[^\d]/g, "")) || null;
  // The same rule the server applies (lib/bidding/reask.ts).
  const reask = needsReask(
    { item: request.item, details: request.details, quantity: request.quantity, budgetKobo: request.budgetKobo },
    { item, details, quantity: qty, budgetKobo: budgetNaira === null ? null : budgetNaira * 100 },
  );
  // Raised or removed: the offers stay, and it helps to say why.
  const keepsOffers = !reask && offers > 0 && (budgetNaira === null ? null : budgetNaira * 100) !== request.budgetKobo;

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await updateRequest(request.id, {
        item: item.trim(),
        details: details.trim(),
        quantity: qty,
        budgetNaira,
        area: area.trim() || null,
      });
      if (!r.ok) return setError(r.error);
      onDone();
      // Old offers were cleared and shops are answering the new version.
      if (r.reasked) live.start(true);
    });
  }

  return (
    <form className={styles.editForm} onSubmit={save}>
      <div className={styles.editFields}>
        <label className={`${ui.field} ${styles.editWide}`}>
          Item
          <input
            className={ui.input}
            value={item}
            onChange={(e) => setItem(e.target.value)}
            required
            maxLength={200}
            autoFocus={focus === "item"}
          />
        </label>
        <label className={`${ui.field} ${styles.editWide}`}>
          Details
          <input
            className={ui.input}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Size, colour, condition…"
            maxLength={500}
          />
        </label>
        <label className={ui.field}>
          Quantity
          <input
            className={ui.input}
            type="number"
            min={1}
            max={1000}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <label className={ui.field}>
          Budget (₦)
          <input
            autoFocus={focus === "budget"}
            className={ui.input}
            inputMode="numeric"
            placeholder="No budget"
            value={budgetNaira ? budgetNaira.toLocaleString("en-NG") : ""}
            onChange={(e) => setBudget(e.target.value)}
          />
        </label>
        <label className={`${ui.field} ${styles.editWide}`}>
          Area
          <input
            className={ui.input}
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Anywhere in Calabar"
            maxLength={120}
          />
        </label>
      </div>

      <AnimatePresence initial={false}>
        {keepsOffers && (
          <motion.p
            key="keeps"
            className={styles.reaskNote}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            Your offers stay. Shops never charge more because your budget went up.
          </motion.p>
        )}
        {reask && (
          <motion.p
            key="reask"
            className={styles.reaskNote}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            {offers > 0
              ? `Shops priced their offers for what you asked before. Saving replaces the ${offers === 1 ? "current offer" : `${offers} current offers`} with new ones.`
              : "Saving asks shops again."}
          </motion.p>
        )}
      </AnimatePresence>

      {error && <p className={ui.errorText}>{error}</p>}

      <div className={styles.editActions}>
        <button type="submit" className={ui.btnPrimary} disabled={pending || !item.trim()}>
          {pending ? "Saving…" : reask ? "Save and ask shops again" : "Save"}
        </button>
        <button type="button" className={ui.btnGhost} onClick={onDone} disabled={pending}>
          Cancel
        </button>
      </div>
    </form>
  );
}
